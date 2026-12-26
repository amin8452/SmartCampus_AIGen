from pydantic import Field

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    OLLAMA_BASE_URL: str = "http://localhost:11434"
    OLLAMA_MODEL: str = "qwen3.5:4b-q4_K_M"
    OLLAMA_KEEP_ALIVE: str = "30m"
    OLLAMA_PRELOAD_MODEL: bool = False
    LLM_NUM_CTX: int = Field(default=4096, ge=1024, le=32768)

    LLM_TEMPERATURE: float = 0.3
    LLM_TIMEOUT: float = 300.0
    LLM_MAX_TOKENS: int = 600

    GENERAL_KNOWLEDGE_ENABLED: bool = True

    RAG_TOP_K: int = Field(default=5, ge=1, le=10)
    RAG_MIN_SIMILARITY: float = Field(default=0.875, ge=0, le=1)
    RAG_BM25_TOP_K: int = Field(default=50, ge=10, le=200)
    RAG_RRF_K: int = Field(default=60, ge=1, le=200)
    RAG_RERANKER_ENABLED: bool = True
    RAG_RERANKER_MODEL: str = "Qwen/Qwen3-Reranker-0.6B"
    RAG_RERANKER_DEVICE: str = "cpu"
    RAG_RERANKER_CANDIDATES: int = Field(default=8, ge=5, le=100)
    RAG_RERANK_MIN_SCORE: float = Field(default=0.5, ge=0, le=1)
    RAG_BM25_CACHE_TTL_SECONDS: int = Field(default=30, ge=1, le=3600)

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore"
    )


settings = Settings()
