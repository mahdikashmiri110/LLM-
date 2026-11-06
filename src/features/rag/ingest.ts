import { createHash } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { getRagDb } from "./db";
import { ragDocuments, ragChunks } from "./db/schema";
import { chunkText, type ChunkOptions } from "./chunker";
import { getEmbedder } from "./embedder";

// Embedding is done in batches so a long document doesn't build one giant
// request once a real (API-backed) embedder is plugged in.
const EMBED_BATCH_SIZE = 64;

const ingestInputSchema = z.object({
  sourceType: z.string().trim().min(1),
  sourceId: z.string().trim().min(1),
  title: z.string().trim().min(1),
  text: z.string(),
  metadata: z.record(z.string(), z.unknown()).optional(),
});

export type IngestInput = z.input<typeof ingestInputSchema>;

export type IngestResult =
  | { status: "ingested"; documentId: number; chunkCount: number }
  | { status: "unchanged"; documentId: number }
  | { status: "empty" };

async function embedAll(chunks: string[]): Promise<number[][]> {
  const embedder = getEmbedder();
  const vectors: number[][] = [];
  for (let i = 0; i < chunks.length; i += EMBED_BATCH_SIZE) {
    vectors.push(...(await embedder.embed(chunks.slice(i, i + EMBED_BATCH_SIZE), "document")));
  }
  return vectors;
}

/**
 * Chunks, embeds, and stores a document. Idempotent per (sourceType, sourceId):
 * re-ingesting identical text with the same embedding model is a no-op;
 * changed text (or a different model) replaces all of the document's previous
 * chunks atomically, so retrieval never sees a mix of old and new chunks.
 */
export async function ingestDocument(input: IngestInput, chunkOptions?: ChunkOptions): Promise<IngestResult> {
  const data = ingestInputSchema.parse(input);
  const db = getRagDb();
  const contentHash = createHash("sha256").update(data.text).digest("hex");
  const embeddingModel = await getEmbedder().identify();

  const existing = await db.query.ragDocuments.findFirst({
    where: and(eq(ragDocuments.sourceType, data.sourceType), eq(ragDocuments.sourceId, data.sourceId)),
  });
  if (existing && existing.contentHash === contentHash && existing.embeddingModel === embeddingModel) {
    return { status: "unchanged", documentId: existing.id };
  }

  const chunks = chunkText(data.text, chunkOptions);
  if (chunks.length === 0) {
    if (existing) await deleteDocument(data.sourceType, data.sourceId);
    return { status: "empty" };
  }

  // Embed outside the transaction — it's the slow part and touches no rows.
  const vectors = await embedAll(chunks);

  const documentId = await db.transaction(async (tx) => {
    const [doc] = await tx
      .insert(ragDocuments)
      .values({
        sourceType: data.sourceType,
        sourceId: data.sourceId,
        title: data.title,
        metadata: data.metadata ?? {},
        contentHash,
        embeddingModel,
      })
      .onConflictDoUpdate({
        target: [ragDocuments.sourceType, ragDocuments.sourceId],
        set: { title: data.title, metadata: data.metadata ?? {}, contentHash, embeddingModel, updatedAt: new Date() },
      })
      .returning({ id: ragDocuments.id });

    await tx.delete(ragChunks).where(eq(ragChunks.documentId, doc.id));
    await tx.insert(ragChunks).values(
      chunks.map((content, chunkIndex) => ({
        documentId: doc.id,
        chunkIndex,
        content,
        embedding: vectors[chunkIndex],
      }))
    );

    return doc.id;
  });

  return { status: "ingested", documentId, chunkCount: chunks.length };
}

export async function deleteDocument(sourceType: string, sourceId: string): Promise<boolean> {
  const deleted = await getRagDb()
    .delete(ragDocuments)
    .where(and(eq(ragDocuments.sourceType, sourceType), eq(ragDocuments.sourceId, sourceId)))
    .returning({ id: ragDocuments.id });
  return deleted.length > 0; // chunks go with it via ON DELETE CASCADE
}
