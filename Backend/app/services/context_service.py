
import re
import unicodedata
from typing import Dict, List, Any

from app.services.llm_service import analyze_with_llm


# =====================================
# 1. CLEAN TEXT
# =====================================

def clean_text(text: str) -> str:
    """
    Clean and normalize OCR text.
    """
    if not text:
        return ""

    text = text.replace("\r\n", "\n").replace("\r", "\n")

    lines = [
        re.sub(r"\s+", " ", line).strip()
        for line in text.split("\n")
    ]

    lines = [line for line in lines if line]

    return "\n".join(lines)


# =====================================
# 2. NORMALIZE VIETNAMESE TEXT
# =====================================

def normalize_text(text: str) -> str:
    """
    Remove Vietnamese diacritics for more robust OCR matching.
    """
    text = unicodedata.normalize("NFD", text.lower())

    text = "".join(
        char for char in text
        if unicodedata.category(char) != "Mn"
    )

    return text.replace("đ", "d")


# =====================================
# 3. EXTRACT PHONE NUMBERS
# =====================================

def extract_phone_numbers(text: str) -> List[str]:
    """
    Extract Vietnamese phone number candidates.
    """
    pattern = r"(?<!\d)(?:\+84|84|0)(?:[\s.-]?\d){8,10}(?!\d)"

    matches = re.findall(pattern, text)

    results = {
        re.sub(r"[\s.-]", "", phone)
        for phone in matches
    }

    return sorted(results)


# =====================================
# 4. EXTRACT BANK ACCOUNTS
# =====================================

def extract_bank_accounts(text: str) -> List[str]:
    """
    Extract bank account numbers near account labels.
    Supports OCR errors and line breaks, including:

    S TÀI KHOẢN :
    TICKET
    700041650880
    """

    normalized = normalize_text(text)

    # Normalize OCR spacing and line breaks
    normalized = re.sub(r"\s+", " ", normalized)

    # Recognize common Vietnamese account labels
    pattern = (
        r"(?:"
        r"so\s*tai\s*khoan"
        r"|s\s*tai\s*khoan"
        r"|tai\s*khoan"
        r"|stk"
        r"|account"
        r")"
        r"\s*[:\-]?\s*"
        r"(?:ticket\s*){0,3}"
        r"(\d{6,20})"
    )

    matches = re.findall(
        pattern,
        normalized,
        flags=re.IGNORECASE
    )

    return list(dict.fromkeys(matches))


# =====================================
# 5. EXTRACT URLS
# =====================================

def extract_urls(text: str) -> List[str]:
    """
    Extract URLs from conversation text.
    """
    pattern = r"(?:https?://|www\.)[^\s<>]+"

    matches = re.findall(
        pattern,
        text,
        flags=re.IGNORECASE
    )

    results = [
        url.rstrip(".,;:!?)]}")
        for url in matches
    ]

    return list(dict.fromkeys(results))


# =====================================
# 6. EXTRACT AMOUNTS
# =====================================

def extract_amounts(text: str) -> List[str]:
    """
    Extract money amount candidates.
    """
    pattern = (
        r"(?<!\w)\d+(?:[.,]\d{3})*"
        r"\s*(?:đ|đồng|vnd|vnđ|triệu|tr|k)"
        r"(?!\w)"
    )

    matches = re.findall(
        pattern,
        text,
        flags=re.IGNORECASE
    )

    return list(dict.fromkeys(matches))


# =====================================
# 7. EXTRACT ALL ENTITIES
# =====================================

def extract_entities(text: str) -> Dict[str, List[str]]:
    """
    Extract all supported entities.
    """
    return {
        "phone_numbers": extract_phone_numbers(text),
        "bank_accounts": extract_bank_accounts(text),
        "urls": extract_urls(text),
        "amounts": extract_amounts(text)
    }


# =====================================
# 8. ANALYZE CONTEXT
# =====================================

def analyze_context(text: str) -> Dict[str, Any]:
    """
    Prepare conversation text, extract entities,
    and analyze scam indicators using Qwen.
    """

    # Step 1: Clean OCR text
    cleaned_text = clean_text(text)

    if not cleaned_text:
        raise ValueError("Input text cannot be empty")

    # Step 2: Extract entities using Regex
    regex_entities = extract_entities(cleaned_text)

    # Step 3: Analyze content using Qwen
    llm_result = analyze_with_llm(cleaned_text)

    # Step 4: Merge entities
    # Regex results take priority.
    llm_entities = llm_result.get("entities", {})

    entities = {}

    for key in [
        "phone_numbers",
        "bank_accounts",
        "urls",
        "amounts"
    ]:
        regex_values = regex_entities.get(key, [])
        llm_values = llm_entities.get(key, [])

        # Use Regex results when available.
        # Use LLM candidates as fallback.
        values = regex_values if regex_values else llm_values

        entities[key] = [
            str(value) for value in values
        ]

    # Step 5: Return complete context analysis
    return {
        "extracted_text": cleaned_text,
        "risk_level": llm_result["risk_level"],
        "summary": llm_result["summary"],
        "primitives": llm_result["primitives"],
        "entities": entities,
        "evidence": llm_result["evidence"]
    }
