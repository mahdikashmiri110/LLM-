-- Runs once, on first start of an empty vectordb volume.
-- drizzle-kit doesn't create extensions, so pgvector is enabled here.
CREATE EXTENSION IF NOT EXISTS vector;
