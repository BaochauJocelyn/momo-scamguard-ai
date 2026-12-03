# MoMo ScamGuard AI — FastAPI Backend

## Runtime

- Python 3.13
- FastAPI + Uvicorn
- Groq Chat Completions API
- Vision/text model configured by `GROQ_VISION_MODEL` (default: `qwen/qwen3.8-27b`)

## Run locally

```bash
python -m venv .venv
# Windows PowerShell: .\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
cp .env.example .env
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

Set `GROQ_API_KEY` in `.env` for local development. Never commit `.env`.

## Routes

- `POST /api/cases/upload`
- `POST /api/v1/cases/{case_id}/context`
- `POST /api/v1/cases/{case_id}/payment`
- `POST /api/v1/cases/{case_id}/network`
- `GET /api/v1/cases/{case_id}/report`
- `GET /health`

## Tests

```bash
python -m unittest discover -s tests -v
```

The API pipeline test mocks the Vision provider; it does not make a real Groq call.
