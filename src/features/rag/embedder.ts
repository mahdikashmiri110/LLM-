import { EMBEDDING_DIMENSIONS, RAG_EMBEDDER, EMBEDDER_URL, EMBEDDER_TIMEOUT_MS } from "./config";

// Retrieval models often embed queries and passages differently (e.g. bge/e5
// use a query prefix), so callers say which one they're embedding.
export type EmbedKind = "query" | "document";

/**
 * Anything that turns text into fixed-length vectors. Ingest and retrieval
 * only depend on this interface; getEmbedder() picks the implementation from
 * RAG_EMBEDDER. Vectors from different embedders aren't comparable, so each
 * document records which one produced it (rag_documents.embedding_model) and
 * ingest re-embeds when that changes.
 */
export interface Embedder {
  readonly dimensions: number;
  // Stable identifier of the model behind this embedder, stored per document.
  identify(): Promise<string>;
  embed(texts: string[], kind: EmbedKind): Promise<number[][]>;
}

// FNV-1a 32-bit — tiny, fast, deterministic string hash.
function fnv1a(str: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

function tokenize(text: string): string[] {
  return text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
}

/**
 * Fallback embedder — no model, no network. Uses the "hashing trick": each
 * word and adjacent word pair is hashed into one of `dimensions` buckets
 * (with a hash-derived sign to reduce collisions), then L2-normalized.
 *
 * It only captures *lexical* overlap (shared words), not meaning — "car" and
 * "automobile" won't match. Use RAG_EMBEDDER=python for real retrieval.
 */
export class HashingEmbedder implements Embedder {
  constructor(readonly dimensions: number = EMBEDDING_DIMENSIONS) {}

  async identify(): Promise<string> {
    return "hashing-v1";
  }

  async embed(texts: string[]): Promise<number[][]> {
    return texts.map((text) => this.embedOne(text));
  }

  private embedOne(text: string): number[] {
    const vec = new Array<number>(this.dimensions).fill(0);
    const tokens = tokenize(text);
    const features = [...tokens, ...tokens.slice(1).map((t, i) => `${tokens[i]}_${t}`)];

    for (const feature of features) {
      const h = fnv1a(feature);
      vec[h % this.dimensions] += h & 0x80000000 ? -1 : 1;
    }

    const norm = Math.sqrt(vec.reduce((sum, v) => sum + v * v, 0));
    return norm === 0 ? vec : vec.map((v) => v / norm);
  }
}

type HealthResponse = { embedModel: string; rerankModel: string; dimensions: number };
type EmbedResponse = { model: string; dimensions: number; embeddings: number[][] };

/**
 * Calls the local Python sentence-transformers service (services/embedder,
 * docker-compose `embedder`). Runs on this machine — not an external API.
 */
export class PythonEmbedder implements Embedder {
  readonly dimensions = EMBEDDING_DIMENSIONS;
  private model: Promise<string> | undefined;

  constructor(private readonly baseUrl: string = EMBEDDER_URL) {}

  private async request<T>(path: string, init?: RequestInit): Promise<T> {
    let res: Response;
    try {
      res = await fetch(`${this.baseUrl}${path}`, { ...init, signal: AbortSignal.timeout(EMBEDDER_TIMEOUT_MS) });
    } catch (e) {
      throw new Error(
        `Embedding service unreachable at ${this.baseUrl} — is the container running? (docker compose up -d embedder)`,
        { cause: e }
      );
    }
    if (!res.ok) {
      throw new Error(`Embedding service ${path} returned ${res.status}: ${await res.text()}`);
    }
    return (await res.json()) as T;
  }

  private checkDimensions(model: string, dimensions: number) {
    if (dimensions !== this.dimensions) {
      throw new Error(
        `Embedding model ${model} produces ${dimensions}-d vectors but the database expects ${this.dimensions}. ` +
          "Change EMBEDDING_DIMENSIONS in src/features/rag/config.ts, then rag:generate + rag:migrate and re-ingest."
      );
    }
  }

  identify(): Promise<string> {
    this.model ??= this.request<HealthResponse>("/health").then((h) => {
      this.checkDimensions(h.embedModel, h.dimensions);
      return `python:${h.embedModel}`;
    });
    // Don't cache a failure (e.g. container still starting) forever.
    this.model.catch(() => (this.model = undefined));
    return this.model;
  }

  async embed(texts: string[], kind: EmbedKind): Promise<number[][]> {
    const data = await this.request<EmbedResponse>("/embed", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ texts, kind }),
    });
    this.checkDimensions(data.model, data.dimensions);
    return data.embeddings;
  }
}

let embedder: Embedder | undefined;

export function getEmbedder(): Embedder {
  embedder ??= RAG_EMBEDDER === "python" ? new PythonEmbedder() : new HashingEmbedder();
  return embedder;
}
