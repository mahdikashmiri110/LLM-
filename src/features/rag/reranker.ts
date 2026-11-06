import { RAG_RERANK, EMBEDDER_URL, EMBEDDER_TIMEOUT_MS } from "./config";

/**
 * Re-scores (query, passage) pairs. Vector search compares two independently
 * made vectors; a reranker reads the query and passage together, which is
 * more accurate but too slow to run over the whole corpus — so retrieve()
 * only reranks the top candidates vector search returns.
 */
export interface Reranker {
  readonly name: string;
  score(query: string, documents: string[]): Promise<number[]>;
}

type RerankResponse = { model: string; scores: number[] };

// Cross-encoder in the local Python service (services/embedder /rerank).
export class PythonReranker implements Reranker {
  name = "python-rerank";

  constructor(private readonly baseUrl: string = EMBEDDER_URL) {}

  async score(query: string, documents: string[]): Promise<number[]> {
    let res: Response;
    try {
      res = await fetch(`${this.baseUrl}/rerank`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ query, documents }),
        signal: AbortSignal.timeout(EMBEDDER_TIMEOUT_MS),
      });
    } catch (e) {
      throw new Error(
        `Rerank service unreachable at ${this.baseUrl} — is the container running? (docker compose up -d embedder)`,
        { cause: e }
      );
    }
    if (!res.ok) {
      throw new Error(`Rerank service returned ${res.status}: ${await res.text()}`);
    }
    const data = (await res.json()) as RerankResponse;
    this.name = `python:${data.model}`;
    return data.scores;
  }
}

let reranker: Reranker | undefined;

// null when reranking is off (RAG_RERANK unset/false) unless `force` is set —
// used when a caller asks for reranking explicitly (retrieve({ rerank: true })).
export function getReranker(force = false): Reranker | null {
  if (!RAG_RERANK && !force) return null;
  reranker ??= new PythonReranker();
  return reranker;
}
