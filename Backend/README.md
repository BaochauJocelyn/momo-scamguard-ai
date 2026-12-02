# MoMo ScamGuard AI — Backend

## 1. Overview

The backend of **MoMo ScamGuard AI** provides RESTful APIs for analyzing potentially fraudulent messages and payment-related content.

The system receives uploaded screenshots or extracted text, processes the content using OCR and AI-based analysis, extracts relevant entities, and generates an overall risk assessment.

## 2. Main Features

- **Image Upload:** Accepts screenshots for scam analysis.
- **OCR Processing:** Extracts text from uploaded images.
- **Context Analysis:** Analyzes message context and identifies potential scam indicators.
- **Entity Extraction:** Detects phone numbers, bank accounts, URLs, and monetary amounts.
- **Payment Analysis:** Analyzes payment information and related risk signals.
- **Network Analysis:** Identifies relationships between extracted entities within the same message.
- **Final Risk Assessment:** Combines analysis results and generates risk levels and safety recommendations.

## 3. Technology Stack

| Technology | Purpose |
|---|---|
| Python | Main programming language |
| FastAPI | Backend REST API framework |
| Pydantic | Data validation and response schemas |
| PaddleOCR | Optical Character Recognition |
| Qwen | AI-based text and context analysis |
| Requests | HTTP communication with external services |
| Uvicorn | ASGI server |

## 4. Project Structure

```text
backend/
├── app/
│   ├── api/
│   │   ├── cases.py
│   │   ├── context.py
│   │   ├── payment.py
│   │   ├── network.py
│   │   └── report.py
│   │
│   ├── core/
│   │   └── config.py
│   │
│   ├── models/
│   │   ├── schemas.py
│   │   └── enums.py
│   │
│   ├── services/
│   │   ├── ocr_service.py
│   │   ├── llm_service.py
│   │   ├── context_service.py
│   │   ├── payment_service.py
│   │   ├── graph_service.py
│   │   └── risk_service.py
│   │
│   └── main.py
│
├── tests/
├── requirements.txt
├── .env.example
└── README.md
```

## 5. Installation

### Requirements

- Python 3.12 (recommended for the current development environment)
- pip
- Git

### Step 1: Create a virtual environment

```bash
python -m venv venv
```

Activate it on Windows PowerShell:

```powershell
.\venv\Scripts\Activate.ps1
```

### Step 2: Install dependencies

```bash
pip install -r requirements.txt
```

### Step 3: Configure environment variables

Create a `.env` file based on `.env.example`.

Configure the required environment variables, including the external AI/OCR service URL if the corresponding service is enabled.

Do not commit `.env`, API keys, authentication tokens, or other secrets to GitHub.

### Step 4: Start the backend

```bash
python -m uvicorn app.main:app --reload
```

The backend will run at:

```text
http://127.0.0.1:8000
```

## 6. API Documentation

FastAPI automatically generates interactive API documentation.

- Swagger UI: http://127.0.0.1:8000/docs
- OpenAPI JSON: http://127.0.0.1:8000/openapi.json

### Main API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/cases/upload` | Upload screenshots and perform OCR |
| POST | `/api/v1/cases/{case_id}/context` | Analyze message context |
| Other analysis routes | Refer to Swagger UI | Payment, network and final assessment |

The exact request parameters and response schemas can be inspected in Swagger UI.

## 7. Risk Assessment

The system supports four risk levels:

- **LOW:** Few suspicious indicators detected.
- **MEDIUM:** Some suspicious signals require further verification.
- **HIGH:** Strong indicators of potential fraud.
- **INSUFFICIENT:** Not enough information to determine the risk level.

The final assessment combines context and payment analysis. Network associations provide supporting information but do not independently prove a real-world relationship.

## 8. Processing Pipeline

```text
Screenshot Upload
       |
       v
OCR Text Extraction
       |
       v
Context Analysis
       |
       v
Entity Extraction
       |
       v
Payment Analysis
       |
       v
Network Analysis
       |
       v
Final Risk Assessment
       |
       v
Safety Recommendations
```

## 9. Limitations

- OCR accuracy depends on screenshot quality and text readability.
- AI analysis may produce incorrect or incomplete interpretations.
- Extracted entities appearing in the same message do not necessarily have a verified real-world relationship.
- Risk levels are advisory and should not be treated as definitive proof of fraud.
- The current case storage uses in-memory data and may be cleared when the backend restarts.

## 10. Credits and Open-Source Tools

This project uses third-party technologies and tools, including FastAPI, PaddleOCR, Pydantic, Qwen, and other dependencies listed in `requirements.txt`.

Please refer to their respective licenses and documentation.

---

**Project:** MoMo ScamGuard AI  
**Component:** Backend  
**Version:** 1.0.0
