import {
  pgTable,
  serial,
  integer,
  text,
  jsonb,
  timestamp,
  vector,
  index,
  uniqueIndex,
  customType,
} from "drizzle-orm/pg-core";
import { relations, sql } from "drizzle-orm";
import { EMBEDDING_DIMENSIONS, FULL_TEXT_LANGUAGE } from "../config";

// Drizzle has no built-in tsvector column; it's only ever read inside SQL
// (keyword search in retrieve.ts), never selected into JS.
export const tsvector = customType<{ data: string }>({
  dataType: () => "tsvector",
});

// One row per ingested source (a project brief, a teacher's reference doc,
// extracted submission text, ...). (sourceType, sourceId) identifies the
// source in the *app* — stored as plain text, never as a foreign key, because
// this database is deliberately separate from the app database.
export const ragDocuments = pgTable(
  "rag_documents",
  {
    id: serial("id").primaryKey(),
    sourceType: text("source_type").notNull(),
    sourceId: text("source_id").notNull(),
    title: text("title").notNull(),
    metadata: jsonb("metadata").$type<Record<string, unknown>>().notNull().default({}),
    // SHA-256 of the raw text — lets re-ingesting unchanged content be a no-op.
    contentHash: text("content_hash").notNull(),
    // Which embedder produced this document's vectors (e.g.
    // "python:BAAI/bge-small-en-v1.5"). Vectors from different models live in
    // different spaces, so ingest re-embeds when this doesn't match.
    embeddingModel: text("embedding_model").notNull().default("unknown"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (t) => [uniqueIndex("rag_documents_source_idx").on(t.sourceType, t.sourceId)]
);

export const ragChunks = pgTable(
  "rag_chunks",
  {
    id: serial("id").primaryKey(),
    documentId: integer("document_id")
      .notNull()
      .references(() => ragDocuments.id, { onDelete: "cascade" }),
    chunkIndex: integer("chunk_index").notNull(),
    content: text("content").notNull(),
    embedding: vector("embedding", { dimensions: EMBEDDING_DIMENSIONS }).notNull(),
    // Postgres keeps this in sync with `content` itself (generated column), so
    // keyword search needs no extra work at ingest time.
    searchVector: tsvector("search_vector")
      .notNull()
      .generatedAlwaysAs(sql.raw(`to_tsvector('${FULL_TEXT_LANGUAGE}', content)`)),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => [
    index("rag_chunks_document_idx").on(t.documentId),
    index("rag_chunks_search_idx").using("gin", t.searchVector),
    // HNSW + cosine ops matches retrieve.ts, which orders by cosineDistance.
    index("rag_chunks_embedding_idx").using("hnsw", t.embedding.op("vector_cosine_ops")),
  ]
);

export const ragDocumentsRelations = relations(ragDocuments, ({ many }) => ({
  chunks: many(ragChunks),
}));

export const ragChunksRelations = relations(ragChunks, ({ one }) => ({
  document: one(ragDocuments, { fields: [ragChunks.documentId], references: [ragDocuments.id] }),
}));
