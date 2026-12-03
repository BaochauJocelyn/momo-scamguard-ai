import re
import unicodedata
from typing import Any

from app.services.llm_service import analyze_with_llm


def clean_text(text: str) -> str:
    if not text:
        return ""
    text = text.replace("\r\n", "\n").replace("\r", "\n")
    lines = [re.sub(r"\s+", " ", line).strip() for line in text.split("\n")]
    return "\n".join(line for line in lines if line)


def normalize_text(text: str) -> str:
    value = unicodedata.normalize("NFD", text.lower())
    value = "".join(char for char in value if unicodedata.category(char) != "Mn")
    return value.replace("đ", "d")


def extract_phone_numbers(text: str) -> list[str]:
    pattern = r"(?<!\d)(?:\+84|84|0)(?:[\s.-]?\d){8,10}(?!\d)"
    return sorted({re.sub(r"[\s.-]", "", value) for value in re.findall(pattern, text)})


def extract_bank_accounts(text: str) -> list[str]:
    normalized = re.sub(r"\s+", " ", normalize_text(text))
    pattern = r"(?:so\s*tai\s*khoan|s\s*tai\s*khoan|tai\s*khoan|stk|account)\s*[:\-]?\s*(?:ticket\s*){0,3}(\d{6,20})"
    return list(dict.fromkeys(re.findall(pattern, normalized, flags=re.IGNORECASE)))


def extract_urls(text: str) -> list[str]:
    matches = re.findall(r"(?:https?://|www\.)[^\s<>]+", text, flags=re.IGNORECASE)
    return list(dict.fromkeys(value.rstrip(".,;:!?)]}") for value in matches))


def extract_amounts(text: str) -> list[str]:
    pattern = r"(?<!\w)\d+(?:[.,]\d{3})*\s*(?:đ|đồng|vnd|vnđ|triệu|triêu|trieu|tr|k)(?!\w)"
    return list(dict.fromkeys(re.findall(pattern, text, flags=re.IGNORECASE)))


def extract_entities(text: str) -> dict[str, list[str]]:
    return {
        "phone_numbers": extract_phone_numbers(text),
        "bank_accounts": extract_bank_accounts(text),
        "urls": extract_urls(text),
        "amounts": extract_amounts(text),
    }


def analyze_context(text: str) -> dict[str, Any]:
    cleaned_text = clean_text(text)
    if not cleaned_text:
        raise ValueError("Input text cannot be empty")
    regex_entities = extract_entities(cleaned_text)
    llm_result = analyze_with_llm(cleaned_text)
    llm_entities = llm_result.get("entities") if isinstance(llm_result.get("entities"), dict) else {}
    merged = {}
    for key in ("phone_numbers", "bank_accounts", "urls", "amounts"):
        merged[key] = list(dict.fromkeys(
            [str(value) for value in regex_entities.get(key, [])]
            + [str(value) for value in llm_entities.get(key, []) if value]
        ))
    return {
        "extracted_text": cleaned_text,
        "risk_level": llm_result.get("risk_level", "INSUFFICIENT"),
        "summary": llm_result.get("summary", "Chưa đủ dữ liệu để đánh giá."),
        "primitives": llm_result.get("primitives", []),
        "entities": merged,
        "evidence": llm_result.get("evidence", []),
    }
