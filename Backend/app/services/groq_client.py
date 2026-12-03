import json
import re
from typing import Any

import requests

from app.core.config import settings


class GroqAPIError(RuntimeError):
    def __init__(self, message: str, status_code: int | None = None):
        super().__init__(message)
        self.status_code = status_code


def chat_json_completion(messages: list[dict[str, Any]]) -> dict[str, Any]:
    """Call Groq's OpenAI-compatible Chat Completions endpoint and parse JSON mode."""
    if not settings.GROQ_API_KEY:
        raise GroqAPIError("Thiếu GROQ_API_KEY trong Environment Variables của Backend.")

    base_url = settings.GROQ_API_BASE_URL.rstrip("/")
    url = f"{base_url}/chat/completions"
    headers = {
        "Authorization": f"Bearer {settings.GROQ_API_KEY}",
        "Content-Type": "application/json",
    }
    payload = {
        "model": settings.GROQ_VISION_MODEL,
        "messages": messages,
        "temperature": 0.1,
        "max_completion_tokens": settings.GROQ_MAX_COMPLETION_TOKENS,
        "response_format": {"type": "json_object"},
        "stream": False,
    }

    try:
        response = requests.post(
            url,
            headers=headers,
            json=payload,
            timeout=settings.GROQ_TIMEOUT_SECONDS,
        )
    except requests.exceptions.Timeout as exc:
        raise GroqAPIError("Groq AI phản hồi quá thời gian chờ. Vui lòng thử lại.", 504) from exc
    except requests.exceptions.RequestException as exc:
        raise GroqAPIError("Không thể kết nối Groq AI. Hãy kiểm tra kết nối Backend.", 502) from exc

    if response.status_code == 429:
        retry_after = response.headers.get("retry-after")
        suffix = f" Thử lại sau {retry_after} giây." if retry_after else " Vui lòng thử lại sau."
        raise GroqAPIError("Groq AI đang giới hạn lượt gọi (HTTP 429)." + suffix, 429)

    if response.status_code in (401, 403):
        raise GroqAPIError("Groq từ chối API key hoặc quyền truy cập. Kiểm tra GROQ_API_KEY và quyền model.", 502)

    if response.status_code >= 400:
        # Do not return provider response bodies: they may include internal request details.
        raise GroqAPIError(f"Groq AI trả về HTTP {response.status_code}.", 502)

    try:
        body = response.json()
        content = body["choices"][0]["message"]["content"]
        if isinstance(content, list):
            content = "".join(
                item.get("text", "") for item in content if isinstance(item, dict)
            )
        if not isinstance(content, str) or not content.strip():
            raise ValueError("Empty message content")
        return parse_json_content(content)
    except (ValueError, KeyError, IndexError, TypeError) as exc:
        raise GroqAPIError("Groq AI trả về JSON không hợp lệ hoặc thiếu nội dung.", 502) from exc


def parse_json_content(content: str) -> dict[str, Any]:
    text = content.strip()
    text = re.sub(r"^```(?:json)?\s*", "", text, flags=re.IGNORECASE)
    text = re.sub(r"\s*```$", "", text)
    parsed = json.loads(text)
    if not isinstance(parsed, dict):
        raise ValueError("Expected a JSON object")
    return parsed
