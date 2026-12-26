FROM python:3.12-slim-bookworm

WORKDIR /app

ENV PYTHONDONTWRITEBYTECODE=1
ENV PYTHONUNBUFFERED=1
ENV PIP_NO_CACHE_DIR=1

RUN apt-get update \
    && apt-get install -y --no-install-recommends \
       ca-certificates \
       libgomp1 \
    && rm -rf /var/lib/apt/lists/*

COPY requirements.txt requirements-ragas.txt ./

# Installation de PyTorch pour CPU
RUN pip install --no-cache-dir torch \
    --index-url https://download.pytorch.org/whl/cpu

RUN pip install --no-cache-dir -r requirements.txt

# Optional isolated evaluator; serving imports never require RAGAS.
ARG INSTALL_RAGAS=false
RUN if [ "$INSTALL_RAGAS" = "true" ]; then \
      python -m venv --system-site-packages /opt/ragas-eval \
      && /opt/ragas-eval/bin/pip install --no-cache-dir -r requirements-ragas.txt; \
    fi

COPY . .

RUN mkdir -p /app/uploads/documents /models/huggingface

EXPOSE 8000

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
