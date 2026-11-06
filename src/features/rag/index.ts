// Public API of the RAG module. Not wired into the app yet — see plan.md.
export { ingestDocument, deleteDocument, type IngestInput, type IngestResult } from "./ingest";
export { retrieve, type RetrieveOptions, type RetrievedChunk } from "./retrieve";
export { buildContext, buildRagPrompt, type BuiltContext } from "./context";
export { chunkText, type ChunkOptions } from "./chunker";
export { getEmbedder, HashingEmbedder, PythonEmbedder, type Embedder, type EmbedKind } from "./embedder";
export { getReranker, PythonReranker, type Reranker } from "./reranker";
export { closeRagDb } from "./db";
