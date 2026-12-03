import re
import unicodedata
from typing import Any, Dict, List, Optional

UNIT = {
    "triệu": 1_000_000, "triêu": 1_000_000, "trieu": 1_000_000, "tr": 1_000_000,
    "nghìn": 1_000, "nghin": 1_000, "ngàn": 1_000, "ngan": 1_000, "k": 1_000,
}
PURPOSE_KEYWORDS = [
    "xác minh", "đảm bảo", "đặt cọc", "nộp phí", "đóng phí", "phí xử lý",
    "hoàn tiền", "trúng thưởng", "mở khóa", "chuyển ngay",
]
TACTIC_KEYS = ("otp", "imperson", "urgen", "threat", "giả danh", "thúc ép", "đe dọa")


def parse_amount_vnd(raw: Any) -> Optional[int]:
    match = re.search(
        r"(\d+(?:[.,]\d+)*)(?:\s*(triệu|triêu|trieu|tr|nghìn|nghin|ngàn|ngan|k)(?!\w))?",
        str(raw).lower(),
    )
    if not match:
        return None
    number, unit = match.groups()
    if re.fullmatch(r"\d{1,3}(?:[.,]\d{3})+", number):
        value = float(re.sub(r"[.,]", "", number))
    else:
        value = float(number.replace(",", "."))
    return int(value * UNIT.get(unit or "", 1))


def _digits(value: Any) -> str:
    if isinstance(value, dict):
        value = value.get("account_number") or value.get("number")
    return re.sub(r"\D", "", str(value or ""))


def _fold(value: Any) -> str:
    text = unicodedata.normalize("NFD", str(value or ""))
    text = "".join(char for char in text if unicodedata.category(char) != "Mn")
    return re.sub(r"\s+", " ", text.replace("đ", "d").replace("Đ", "D")).strip().lower()


def _money_value(value: Any) -> Optional[int]:
    return parse_amount_vnd(value)


def _manual_comparison(expected: Dict[str, Any]) -> dict:
    pairs = [
        ("recipient", "Tên người nhận", expected.get("expected_recipient_name"), expected.get("entered_recipient_name")),
        ("account", "Số tài khoản", expected.get("expected_account"), expected.get("entered_account")),
        ("amount", "Số tiền", expected.get("expected_amount"), expected.get("entered_amount")),
    ]
    fields = []
    for key, label, expected_value, entered_value in pairs:
        expected_text = str(expected_value).strip() if expected_value is not None else ""
        entered_text = str(entered_value).strip() if entered_value is not None else ""
        if not expected_text or not entered_text:
            status = "INSUFFICIENT_DATA"
        elif key == "account":
            status = "MATCH" if _digits(expected_text) == _digits(entered_text) else "MISMATCH"
        elif key == "amount":
            expected_amount = _money_value(expected_text)
            entered_amount = _money_value(entered_text)
            if expected_amount is None or entered_amount is None:
                status = "INSUFFICIENT_DATA"
            else:
                status = "MATCH" if expected_amount == entered_amount else "MISMATCH"
        else:
            status = "MATCH" if _fold(expected_text) == _fold(entered_text) else "MISMATCH"
        fields.append({
            "field": key,
            "label": label,
            "expected_value": expected_text,
            "entered_value": entered_text,
            "status": status,
        })
    return {
        "fields": fields,
        "bank_verification": "UNVERIFIED",
        "mismatch_count": sum(item["status"] == "MISMATCH" for item in fields),
        "checked_count": sum(item["status"] != "INSUFFICIENT_DATA" for item in fields),
    }


def analyze_payment(context: Dict[str, Any], expected: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
    expected = expected or {}
    entities = context.get("entities") or {}
    primitives = context.get("primitives") or []
    text = f"{context.get('extracted_text') or ''} {context.get('summary') or ''}"
    folded = _fold(text)

    amounts = sorted({
        value for value in (parse_amount_vnd(item) for item in entities.get("amounts") or []) if value
    })
    accounts = sorted({
        digits for digits in (_digits(item) for item in entities.get("bank_accounts") or [])
        if 6 <= len(digits) <= 20
    })

    primitive_names = [str(item.get("name", "")).lower() for item in primitives if isinstance(item, dict)]
    has_payment = any("payment" in name or "thanh toán" in name or "chuyen tien" in name for name in primitive_names)
    has_tactics = any(key in name for name in primitive_names for key in TACTIC_KEYS)
    suspicious_purposes = [keyword for keyword in PURPOSE_KEYWORDS if _fold(keyword) in folded]

    manual = _manual_comparison(expected) if any(
        expected.get(key) is not None
        for key in ("expected_recipient_name", "entered_recipient_name", "expected_account", "entered_account", "expected_amount", "entered_amount")
    ) else None
    manual_mismatch = bool(manual and manual["mismatch_count"] > 0)

    detected_expected_amount = expected.get("expected_amount")
    expected_account = _digits(expected.get("expected_account"))
    expected_name = _fold(expected.get("expected_recipient_name"))

    if manual and any(item["field"] == "amount" and item["status"] != "INSUFFICIENT_DATA" for item in manual["fields"]):
        amount_status = next(item["status"] for item in manual["fields"] if item["field"] == "amount")
    elif not amounts:
        amount_status = "NOT_FOUND"
    elif detected_expected_amount is not None:
        expected_amount_value = _money_value(detected_expected_amount)
        amount_status = (
            "MATCH" if expected_amount_value in amounts else "MISMATCH"
        ) if expected_amount_value is not None else "INSUFFICIENT_DATA"
    else:
        amount_status = "DETECTED"

    if manual and any(item["field"] in {"recipient", "account"} and item["status"] != "INSUFFICIENT_DATA" for item in manual["fields"]):
        recipient_status = "MISMATCH" if any(
            item["field"] in {"recipient", "account"} and item["status"] == "MISMATCH"
            for item in manual["fields"]
        ) else "MATCH"
    else:
        checks = []
        if expected_account:
            checks.append(expected_account in accounts)
        if expected_name:
            checks.append(expected_name in folded)
        if checks:
            recipient_status = "MATCH" if all(checks) else "MISMATCH"
        elif accounts:
            recipient_status = "DETECTED"
        else:
            recipient_status = "NOT_FOUND"

    findings: List[str] = []
    if amounts:
        findings.append("Số tiền phát hiện trong nội dung: " + ", ".join(f"{value:,} VND" for value in amounts) + ".")
    if accounts:
        findings.append("Tài khoản phát hiện trong nội dung: " + ", ".join(accounts) + ".")
    if suspicious_purposes:
        findings.append("Có nội dung thanh toán cần xác minh: " + ", ".join(suspicious_purposes) + ".")
    if manual:
        for field in manual["fields"]:
            if field["status"] == "MISMATCH":
                findings.append(f"{field['label']} nhập vào không khớp với thông tin dự kiến.")
        if manual["checked_count"]:
            findings.append("Đã đối chiếu các trường người dùng cung cấp; đây không phải xác minh trực tiếp với ngân hàng.")

    if not (amounts or accounts or has_payment or manual and manual["checked_count"]):
        risk_level = "INSUFFICIENT"
        findings.append("Chưa tìm thấy đủ thông tin thanh toán để đánh giá.")
    elif manual_mismatch or "MISMATCH" in (amount_status, recipient_status):
        risk_level = "HIGH"
        findings.append("Có ít nhất một trường thông tin thanh toán không khớp; cần dừng giao dịch và xác minh độc lập.")
    elif has_payment and has_tactics:
        risk_level = "HIGH"
        findings.append("Yêu cầu thanh toán đi kèm dấu hiệu thủ đoạn đáng ngờ.")
    elif suspicious_purposes:
        risk_level = "MEDIUM"
    elif amounts or accounts or has_payment or manual and manual["checked_count"]:
        risk_level = "LOW"
        findings.append("Đã nhận diện thông tin thanh toán nhưng chưa đủ bằng chứng để xác định hành vi gian lận.")
    else:
        risk_level = "INSUFFICIENT"

    result = {
        "amount_status": amount_status,
        "recipient_status": recipient_status,
        "purpose_status": "SUSPICIOUS" if suspicious_purposes else "UNKNOWN",
        "risk_level": risk_level,
        "findings": findings,
        "detected_amounts_vnd": amounts,
        "detected_accounts": accounts,
    }
    if manual:
        result["manual_comparison"] = manual
    return result
