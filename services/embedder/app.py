"""Local embedding + reranking service for src/features/rag.

Runs sentence-transformers models on CPU. No external API: the models are
downloaded once from Hugging Face into HF_HOME and served from disk after that.

Endpoints:
  GET  /health   -> model names + embedding dimensions
  POST /embed    -> {"texts": [...], "kind": "query" | "document"}
  POST /rerank   -> {"query": "...", "documents": [...]}
"""

import os
from typing import Literal

from fastapi import FastAPI
from pydantic import BaseModel, Field
from sentence_transformers import CrossEncoder, SentenceTransformer

EMBED_MODEL = os.environ.get("EMBED_MODEL", "BAAI/bge-small-en-v1.5")
RERANK_MODEL = os.environ.get("RERANK_MODEL", "cross-encoder/ms-marco-MiniLM-L-6-v2")

# Some retrieval models are trained with a prefix that tells them whether a
# text is a search query or a passage. Using the wrong (or no) prefix quietly
# costs accuracy, so it's applied here rather than left to every caller.
QUERY_PREFIXES = {
    "BAAI/bge-small-en-v1.5": "Represent this sentence for searching relevant passages: ",
    "BAAI/bge-base-en-v1.5": "Represent this sentence for searching relevant passages: ",
    "intfloat/multilingual-e5-small": "query: ",
    "intfloat/e5-small-v2": "query: ",
}
DOCUMENT_PREFIXES = {
    "intfloat/multilingual-e5-small": "passage: ",
    "intfloat/e5-small-v2": "passage: ",
}

embedder = SentenceTransformer(EMBED_MODEL, device="cpu")
reranker = CrossEncoder(RERANK_MODEL, device="cpu")
DIMENSIONS = embedder.get_sentence_embedding_dimension()

app = FastAPI(title="LMS RAG embedder")


class EmbedRequest(BaseModel):
    texts: list[str] = Field(min_length=1, max_length=256)
    kind: Literal["query", "document"] = "document"


class RerankRequest(BaseModel):
    query: str = Field(min_length=1)
    documents: list[str] = Field(min_length=1, max_length=200)


@app.get("/health")
def health():
    return {"embedModel": EMBED_MODEL, "rerankModel": RERANK_MODEL, "dimensions": DIMENSIONS}


@app.post("/embed")
def embed(req: EmbedRequest):
    prefixes = QUERY_PREFIXES if req.kind == "query" else DOCUMENT_PREFIXES
    prefix = prefixes.get(EMBED_MODEL, "")
    vectors = embedder.encode(
        [prefix + t for t in req.texts],
        normalize_embeddings=True,  # unit length, so cosine distance in pgvector is exact
        batch_size=32,
    )
    return {"model": EMBED_MODEL, "dimensions": DIMENSIONS, "embeddings": vectors.tolist()}


@app.post("/rerank")
def rerank(req: RerankRequest):
    # A cross-encoder reads query and passage together, which is slower than
    # comparing vectors but noticeably more accurate — so it only re-scores
    # the small candidate set vector search already narrowed down.
    scores = reranker.predict([(req.query, d) for d in req.documents], batch_size=32)
    return {"model": RERANK_MODEL, "scores": [float(s) for s in scores]}
