import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

// Its own client and connection string — never src/db. The vector store is a
// separate database (docker-compose `vectordb`), so importing the app DB here
// would silently point RAG queries at the wrong place.
function createRagDb() {
  const url = process.env.VECTOR_DATABASE_URL;
  if (!url) {
    throw new Error("VECTOR_DATABASE_URL is not set. Start the vectordb container and add it to .env.");
  }
  const client = postgres(url);
  return { db: drizzle(client, { schema }), client };
}

let instance: ReturnType<typeof createRagDb> | undefined;

// Lazy so that merely importing the RAG module (e.g. from the app) doesn't
// require the vector DB to be configured.
export function getRagDb() {
  instance ??= createRagDb();
  return instance.db;
}

export async function closeRagDb() {
  await instance?.client.end();
  instance = undefined;
}
