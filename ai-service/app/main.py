import asyncio
import logging

from fastapi import FastAPI
from app.api.routes import router
from app.api.agent_router import agent_router
from app.api.nlu_router import nlu_router

logger = logging.getLogger(__name__)
app_logger = logging.getLogger("app")
if not app_logger.handlers:
    diagnostic_handler = logging.StreamHandler()
    diagnostic_handler.setFormatter(logging.Formatter("%(asctime)s %(levelname)s %(name)s %(message)s"))
    app_logger.addHandler(diagnostic_handler)
app_logger.setLevel(logging.INFO)
app_logger.propagate = False

app = FastAPI(
    title="SmartCampus AI Service",
    description="AI service for the SmartCampus platform",
    version="1.0.0"
)

app.include_router(router)
app.include_router(agent_router)
app.include_router(nlu_router)


async def _preload_local_model():
    from app.core.config import settings
    from app.services.llm_service import llm_service

    try:
        await llm_service.generate_response(
            [
                {"role": "system", "content": "Réponds uniquement par OK."},
                {"role": "user", "content": "OK"},
            ],
            max_tokens=2,
            temperature=0.0,
        )
        logger.info("Configured local language model is ready.")
    except Exception:
        logger.warning("Configured local language model could not be preloaded.")


@app.on_event("startup")
async def start_local_model_preload():
    from app.core.config import settings

    if settings.OLLAMA_PRELOAD_MODEL:
        app.state.local_model_preload = asyncio.create_task(_preload_local_model())


@app.get("/")
async def root():
    return {
        "message": "SmartCampus AI Service is running!",
        "status": "healthy"
    }

@app.on_event("startup")
def start_document_worker():
    # Unit tests can disable the real database worker explicitly.
    import os
    if os.getenv("SC_DOCUMENT_WORKER", "1") == "1":
        from app.services.document_worker import start_worker
        app.state.document_worker = start_worker()


@app.on_event("shutdown")
def stop_document_worker():
    worker = getattr(app.state, "document_worker", None)
    if worker:
        stop, thread = worker
        stop.set()
        thread.join(timeout=3)

@app.on_event("startup")
def start_admission_mail_worker():
    import os
    if os.getenv("SMTP_ENABLED","0") == "1":
        from app.services.admission_mail import start_mail_worker
        app.state.admission_mail_worker = start_mail_worker()

@app.on_event("shutdown")
def stop_admission_mail_worker():
    worker = getattr(app.state, "admission_mail_worker", None)
    if worker:
        stop, thread = worker
        stop.set()
        thread.join(timeout=3)
