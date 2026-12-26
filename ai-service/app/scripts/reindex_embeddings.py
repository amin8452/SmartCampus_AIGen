"""Re-embed the current published corpus transactionally with the configured model."""
from __future__ import annotations

import time

from app.config.embedding_config import (
    EMBEDDING_BATCH_SIZE,
    EMBEDDING_DIMENSION,
    EMBEDDING_MODEL,
)
from app.database.connection import get_db_connection
from app.database.vector_store import load_published_chunks
from app.services.embedding_service import generate_embeddings


def main() -> None:
    started = time.perf_counter()
    passages = load_published_chunks()
    if not passages:
        raise RuntimeError("No published chunks were found; no vectors were changed.")

    print(
        f"index_start model={EMBEDDING_MODEL} dimension={EMBEDDING_DIMENSION} "
        f"published_chunks={len(passages)} batch_size={EMBEDDING_BATCH_SIZE}",
        flush=True,
    )
    vectors: list[list[float]] = []
    total_batches = (len(passages) + EMBEDDING_BATCH_SIZE - 1) // EMBEDDING_BATCH_SIZE
    for offset in range(0, len(passages), EMBEDDING_BATCH_SIZE):
        batch = passages[offset:offset + EMBEDDING_BATCH_SIZE]
        vectors.extend(generate_embeddings([p["content"] for p in batch]))
        print(
            f"embedding_progress chunks={min(offset + len(batch), len(passages))}/"
            f"{len(passages)} batches={offset // EMBEDDING_BATCH_SIZE + 1}/{total_batches}",
            flush=True,
        )

    if len(vectors) != len(passages) or any(len(vector) != EMBEDDING_DIMENSION for vector in vectors):
        raise RuntimeError("Generated embedding count or dimension does not match the corpus.")

    rows = [(vector, passage["chunk_id"]) for passage, vector in zip(passages, vectors)]
    with get_db_connection() as connection:
        # Finish the read transaction before starting the all-or-nothing update.
        connection.commit()
        with connection.transaction():
            with connection.cursor() as cursor:
                cursor.executemany(
                    "UPDATE document_chunks SET embedding = %s WHERE id = %s",
                    rows,
                )
                if cursor.rowcount != len(rows):
                    raise RuntimeError(
                        f"Expected to update {len(rows)} chunks; updated {cursor.rowcount}."
                    )

    print(
        f"index_complete updated_chunks={len(rows)} model={EMBEDDING_MODEL} "
        f"dimension={EMBEDDING_DIMENSION} duration_seconds={time.perf_counter() - started:.1f}",
        flush=True,
    )


if __name__ == "__main__":
    main()
