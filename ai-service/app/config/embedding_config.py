
import os


EMBEDDING_MODEL = os.getenv(
    "EMBEDDING_MODEL",
    "Qwen/Qwen3-Embedding-0.6B",
)

EMBEDDING_DIMENSION = int(
    os.getenv("EMBEDDING_DIMENSION", "384")
)

EMBEDDING_BATCH_SIZE = int(
    os.getenv("EMBEDDING_BATCH_SIZE", "8")
)

EMBEDDING_MAX_LENGTH = int(
    os.getenv("EMBEDDING_MAX_LENGTH", "512")
)

EMBEDDING_NORMALIZE = (
    os.getenv("EMBEDDING_NORMALIZE", "true").lower() == "true"
)

EMBEDDING_DEVICE = os.getenv("EMBEDDING_DEVICE", "cpu")
EMBEDDING_QUERY_INSTRUCTION = os.getenv(
    "EMBEDDING_QUERY_INSTRUCTION",
    "Given a user's question about SmartCampus, retrieve published university passages that directly answer it.",
)


if EMBEDDING_MODEL == "Qwen/Qwen3-Embedding-0.6B" and not 32 <= EMBEDDING_DIMENSION <= 1024:
    raise ValueError(
        "Qwen3-Embedding-0.6B output dimension must be between 32 and 1024."
    )

if EMBEDDING_MODEL == "intfloat/multilingual-e5-small" and EMBEDDING_DIMENSION != 384:
    raise ValueError("multilingual-e5-small must use 384 dimensions.")

if EMBEDDING_BATCH_SIZE <= 0:
    raise ValueError("EMBEDDING_BATCH_SIZE must be positive.")

if EMBEDDING_MAX_LENGTH <= 0:
    raise ValueError("EMBEDDING_MAX_LENGTH must be positive.")
