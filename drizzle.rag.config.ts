import { defineConfig } from "drizzle-kit";

// Separate from drizzle.config.ts on purpose: the RAG vector store is its own
// database (docker-compose `vectordb` service) with its own migrations folder.
export default defineConfig({
  out: "./drizzle-rag",
  schema: "./src/features/rag/db/schema.ts",
  dialect: "postgresql",
  dbCredentials: {
    url: process.env.VECTOR_DATABASE_URL!,
  },
});
