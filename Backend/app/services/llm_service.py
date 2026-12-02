
import requests

from app.core.config import settings


def analyze_with_llm(text: str) -> dict:
    """
    Send OCR text to Qwen API on Kaggle
    and receive scam analysis results.
    """

    # 1. Check configuration
    if not settings.QWEN_API_URL:
        raise RuntimeError(
            "QWEN_API_URL chưa được cấu hình trong .env"
        )

    if not settings.QWEN_API_KEY:
        raise RuntimeError(
            "QWEN_API_KEY chưa được cấu hình trong .env"
        )

    if not text or not text.strip():
        raise ValueError("Input text cannot be empty")

    # 2. Prepare request
    headers = {
        "X-API-Key": settings.QWEN_API_KEY,
        "ngrok-skip-browser-warning": "true"
    }

    payload = {
        "text": text.strip()
    }

    print("\n=== DEBUG QWEN REQUEST ===")
    print("API URL:", settings.QWEN_API_URL)
    print("TEXT LENGTH:", len(text))
    print("PAYLOAD TEXT LENGTH:", len(payload["text"]))

    try:
        # IMPORTANT: Use data=payload, NOT json=payload.
        # Kaggle endpoint receives text through Form().
        response = requests.post(
            settings.QWEN_API_URL,
            data=payload,
            headers=headers,
            timeout=settings.QWEN_TIMEOUT_SECONDS
        )

        response.raise_for_status()

        # 3. Parse response
        result = response.json()

        if not isinstance(result, dict):
            raise ValueError(
                "Qwen response must be a JSON object"
            )

        required_keys = {
            "risk_level",
            "summary",
            "primitives",
            "entities",
            "evidence"
        }

        missing_keys = required_keys - set(result.keys())

        if missing_keys:
            raise ValueError(
                f"Qwen response is missing fields: "
                f"{sorted(missing_keys)}"
            )

        print("QWEN RESPONSE: SUCCESS")
        print("RISK LEVEL:", result["risk_level"])

        return result

    except requests.exceptions.Timeout as e:
        raise RuntimeError(
            "Qwen API request timed out"
        ) from e

    except requests.exceptions.HTTPError as e:
        status_code = e.response.status_code
        error_detail = e.response.text[:2000]

        raise RuntimeError(
            f"Qwen API returned HTTP error: {status_code}. "
            f"Details: {error_detail}"
        ) from e

    except requests.exceptions.RequestException as e:
        raise RuntimeError(
            f"Cannot connect to Qwen API: {str(e)}"
        ) from e

    except ValueError as e:
        raise RuntimeError(
            f"Invalid Qwen API response: {str(e)}"
        ) from e
