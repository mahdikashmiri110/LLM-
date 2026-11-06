FROM python:3.12-slim

WORKDIR /app

# CPU-only torch first — the default wheel bundles CUDA and is several GB.
RUN pip install --no-cache-dir torch --index-url https://download.pytorch.org/whl/cpu

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY app.py .

# Models download from Hugging Face on first start into this cache (a named
# volume in docker-compose.yml), then load from disk with no network after that.
ENV HF_HOME=/models

EXPOSE 8000
CMD ["uvicorn", "app:app", "--host", "0.0.0.0", "--port", "8000"]
