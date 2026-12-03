from typing import Any, Dict, List, Optional

ORDER = {"INSUFFICIENT": 0, "LOW": 1, "MEDIUM": 2, "HIGH": 3}
SEVERITY_ORDER = {"HIGH": 3, "MEDIUM": 2, "LOW": 1}

RECOMMENDATIONS = {
    "HIGH": [
        "Tạm dừng giao dịch và không cung cấp mã OTP, mật khẩu hoặc thông tin thẻ.",
        "Xác minh người nhận qua một kênh độc lập, chính thức trước khi chuyển tiền.",
        "Không bấm vào đường dẫn lạ; lưu lại bằng chứng để báo cáo nếu cần.",
    ],
    "MEDIUM": [
        "Chưa chuyển tiền cho đến khi xác minh được người gửi và người nhận.",
        "Kiểm tra kỹ tên chủ tài khoản, số tài khoản và mục đích thanh toán.",
        "Không cung cấp OTP hoặc mã xác thực cho người khác.",
    ],
    "LOW": [
        "Trong dữ liệu đã cung cấp, chưa thấy dấu hiệu bất thường rõ ràng.",
        "Vẫn cần xác minh người nhận qua kênh chính thức trước khi giao dịch.",
    ],
    "INSUFFICIENT": [
        "Chưa đủ dữ liệu để đánh giá. Hãy tải ảnh rõ hơn hoặc cung cấp thêm phần hội thoại liên quan.",
    ],
}


def _level(value: Any) -> str:
    value = getattr(value, "value", value)
    value = str(value or "").upper()
    return value if value in ORDER else "INSUFFICIENT"


def calculate_risk(
    context: Optional[Dict[str, Any]],
    payment: Optional[Dict[str, Any]] = None,
    network: Optional[Dict[str, Any]] = None,
) -> Dict[str, Any]:
    context = context or {}
    payment = payment or {}
    network = network or {}

    context_level = _level(context.get("risk_level"))
    payment_level = _level(payment.get("risk_level")) if payment else None
    levels = [context_level] + ([payment_level] if payment_level is not None else [])
    final_level = max(levels, key=lambda level: ORDER[level])

    primitives = [item for item in context.get("primitives") or [] if isinstance(item, dict)]
    primitives.sort(key=lambda item: SEVERITY_ORDER.get(str(item.get("severity", "")).upper(), 0), reverse=True)
    reasons: List[str] = [
        f"{item.get('name', 'Dấu hiệu')}: {item.get('description', '')}".strip()
        for item in primitives[:5]
    ]

    if payment and payment_level is not None:
        reasons.extend(f"Thanh toán: {finding}" for finding in payment.get("findings") or [])

    if network.get("entity_status") == "AVAILABLE":
        count = len(network.get("related_entities") or [])
        reasons.append(
            f"Mạng lưới: trích xuất {count} thực thể trong cùng nội dung; đây chưa phải quan hệ thực tế đã được xác minh."
        )

    if not reasons:
        reasons.append("Chưa phát hiện bằng chứng cụ thể đủ mạnh trong dữ liệu được cung cấp.")

    recommendations = RECOMMENDATIONS[final_level]
    if final_level == "HIGH":
        summary = "Phát hiện ít nhất một tín hiệu rủi ro mạnh hoặc thông tin thanh toán không khớp. Hãy dừng giao dịch và xác minh độc lập."
    elif final_level == "MEDIUM":
        summary = "Có dấu hiệu cần xác minh thêm trước khi giao dịch. Chưa nên chuyển tiền khi các thông tin liên quan chưa rõ ràng."
    elif final_level == "LOW":
        summary = "Chưa phát hiện dấu hiệu bất thường rõ ràng trong dữ liệu đã cung cấp. Kết quả này không bảo đảm giao dịch an toàn."
    else:
        summary = "Chưa đủ bằng chứng để đánh giá mức độ rủi ro. Hãy cung cấp nội dung rõ và đầy đủ hơn."

    return {
        "risk_level": final_level,
        "summary": summary,
        "reasons": reasons,
        "recommendations": recommendations,
        "components": {
            "context": context_level,
            "payment": payment_level,
            "network": network.get("entity_status") if network else None,
        },
    }
