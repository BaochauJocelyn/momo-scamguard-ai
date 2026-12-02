
import re
import unicodedata
from typing import Any, Dict, List, Optional


ORDER = {
    "INSUFFICIENT": 0,
    "LOW": 1,
    "MEDIUM": 2,
    "HIGH": 3,
}

SEVERITY_ORDER = {
    "HIGH": 3,
    "MEDIUM": 2,
    "LOW": 1,
}


RECOMMENDATIONS = {
    "HIGH": [
        "Không chuyển tiền và không cung cấp mã OTP, mật khẩu hay thông tin thẻ.",
        "Ngừng liên lạc với người gửi và không bấm vào đường link lạ.",
        "Liên hệ ngân hàng hoặc ví điện tử qua kênh chính thức để kiểm tra tài khoản.",
        "Lưu lại tin nhắn, số tài khoản, số điện thoại và báo cho cơ quan công an địa phương.",
    ],
    "MEDIUM": [
        "Chưa chuyển tiền cho đến khi xác minh được người nhận.",
        "Xác minh yêu cầu thanh toán qua kênh chính thức của đơn vị bán hàng.",
        "Kiểm tra kỹ tên chủ tài khoản và số tài khoản nhận tiền.",
        "Không cung cấp OTP, mật khẩu hoặc mã xác thực nếu chưa xác minh mục đích.",
    ],
    "LOW": [
        "Có ít dấu hiệu bất thường, nhưng vẫn nên kiểm tra thông tin người nhận trước khi giao dịch.",
    ],
    "INSUFFICIENT": [
        "Chưa đủ dữ liệu để đánh giá. Hãy thử ảnh rõ hơn hoặc đầy đủ cuộc trò chuyện hơn.",
    ],
}


def _level(value: Any) -> str:
    value = getattr(value, "value", value)
    value = str(value or "").upper()
    return value if value in ORDER else "INSUFFICIENT"


def _normalize_text(text: Any) -> str:
    """Chuẩn hóa văn bản, bỏ dấu tiếng Việt và xử lý khoảng trắng."""
    text = unicodedata.normalize("NFD", str(text or ""))

    text = "".join(
        char
        for char in text
        if unicodedata.category(char) != "Mn"
    )

    text = text.replace("đ", "d").replace("Đ", "D")
    text = text.lower()

    return re.sub(r"\s+", " ", text).strip()


def _has_payment_request(context: Dict[str, Any]) -> bool:
    """
    Nhận diện nội dung yêu cầu thanh toán.

    Có xét đến lỗi OCR như:
    - giao dịch -> giao dch
    - chuyển khoản -> chuyen khoan
    """

    text = _normalize_text(
        context.get("extracted_text")
    )

    keywords = [
        "chuyen khoan",
        "chuyen tien",
        "thanh toan",
        "giao dich",
        "giao dch",
        "chuyen",
    ]

    if any(keyword in text for keyword in keywords):
        return True

    entities = context.get("entities") or {}

    has_amount = bool(entities.get("amounts"))
    has_account = bool(entities.get("bank_accounts"))

    return has_amount and has_account


def _has_code_request(context: Dict[str, Any]) -> bool:
    """
    Phát hiện yêu cầu gửi mã.

    Không mặc định mã được nhắc đến là OTP.
    """

    text = _normalize_text(
        context.get("extracted_text")
    )

    patterns = [
        r"\bgui\s+ma\b",
        r"\bgi\s+ma\b",
        r"\bgui\s+code\b",
        r"\bsend\s+(?:the\s+)?code\b",
        r"\bma\s+xac\s+thuc\b",
        r"\bma\s+xac\s+minh\b",
    ]

    return any(
        re.search(pattern, text)
        for pattern in patterns
    )


def calculate_risk(
    context: Optional[Dict[str, Any]],
    payment: Optional[Dict[str, Any]] = None,
    network: Optional[Dict[str, Any]] = None,
) -> Dict[str, Any]:

    context = context or {}
    payment = payment or {}
    network = network or {}

    # ---------------------------------
    # 1. Lấy mức rủi ro từng thành phần
    # ---------------------------------

    context_level = _level(
        context.get("risk_level")
    )

    payment_level = (
        _level(payment.get("risk_level"))
        if payment
        else None
    )

    # ---------------------------------
    # 2. Mức rủi ro cơ bản
    # ---------------------------------

    levels = [context_level]

    if payment_level is not None:
        levels.append(payment_level)

    final_level = max(
        levels,
        key=lambda level: ORDER[level],
    )

    # ---------------------------------
    # 3. Lấy Semantic Primitives
    # ---------------------------------

    primitives = [
        primitive
        for primitive in context.get("primitives") or []
        if isinstance(primitive, dict)
    ]

    primitives.sort(
        key=lambda primitive: SEVERITY_ORDER.get(
            str(primitive.get("severity", "")).upper(),
            0,
        ),
        reverse=True,
    )

    reasons: List[str] = [
        f"{primitive.get('name')}: {primitive.get('description')}"
        for primitive in primitives[:5]
    ]

    # ---------------------------------
    # 4. Kiểm tra yêu cầu thanh toán
    # ---------------------------------

    has_payment_request = _has_payment_request(
        context
    )

    has_code_request = _has_code_request(
        context
    )

    # ---------------------------------
    # 5. Kết hợp tín hiệu rủi ro
    # ---------------------------------

    if (
        final_level in ("LOW", "INSUFFICIENT")
        and has_payment_request
        and has_code_request
    ):

        final_level = "MEDIUM"

        reasons.append(
            "Nội dung đồng thời yêu cầu gửi mã "
            "và thanh toán; cần xác minh trước khi giao dịch."
        )

    # ---------------------------------
    # 6. Bổ sung Findings từ Payment
    # ---------------------------------

    if payment and payment_level != "INSUFFICIENT":

        reasons.extend(
            f"Thanh toán: {finding}"
            for finding in payment.get("findings") or []
        )

    # ---------------------------------
    # 7. Thông tin Network
    # ---------------------------------

    if network.get("entity_status") == "AVAILABLE":

        related_entities = (
            network.get("related_entities") or []
        )

        entity_count = len(related_entities)

        reasons.append(
            f"Mạng lưới: trích xuất được {entity_count} "
            "thực thể trong cùng tin nhắn "
            "(chưa đủ để kết luận có liên hệ thực tế)."
        )

    # ---------------------------------
    # 8. Recommendations
    # ---------------------------------

    recommendations: List[str] = []

    has_otp_primitive = any(
        "otp" in str(primitive.get("name", "")).lower()
        for primitive in primitives
    )

    if has_otp_primitive:
        recommendations.append(
            "Tuyệt đối không cung cấp mã OTP cho bất kỳ ai, "
            "kể cả người xưng là nhân viên ngân hàng."
        )

    recommendations.extend(
        RECOMMENDATIONS[final_level]
    )

    # ---------------------------------
    # 9. Summary
    # ---------------------------------

    base_summary = str(
        context.get("summary") or ""
    ).strip()

    summary = (
        f"Mức rủi ro tổng hợp: {final_level}."
    )

    if final_level == "MEDIUM" and has_code_request and has_payment_request:
        summary += (
            " Nội dung có yêu cầu gửi mã và thanh toán. "
            "Cần xác minh người nhận và mục đích của mã "
            "trước khi thực hiện giao dịch."
        )

    elif base_summary:
        summary += f" {base_summary}"

    # ---------------------------------
    # 10. Trả kết quả
    # ---------------------------------

    return {
        "risk_level": final_level,
        "summary": summary,
        "reasons": reasons,
        "recommendations": recommendations,
        "components": {
            "context": context_level,
            "payment": payment_level,
            "network": network.get("entity_status"),
        },
    }
