from typing import Any

from app.services.groq_client import chat_json_completion


TEXT_SYSTEM_PROMPT = """Bạn là ScamGuard AI, chuyên viên phân tích an toàn giao dịch tại Việt Nam.
Phân tích nội dung bằng tiếng Việt. Chỉ trả JSON object hợp lệ.
Không suy đoán thực thể hoặc bằng chứng không có trong văn bản. HIGH chỉ khi có bằng chứng mạnh.
"""


def analyze_with_llm(text: str) -> dict[str, Any]:
    if not text or not text.strip():
        raise ValueError("Input text cannot be empty")

    prompt = f"""Phân tích văn bản sau để phát hiện dấu hiệu lừa đảo. Đọc kỹ dấu hiệu giả danh, xin OTP/mã xác thực, thúc ép, đe dọa, yêu cầu thanh toán bất thường và URL đáng ngờ.

VĂN BẢN:
{text.strip()}

Trả đúng JSON có các trường: risk_level (LOW/MEDIUM/HIGH/INSUFFICIENT), summary, primitives (array object gồm name, description, severity), entities (phone_numbers, bank_accounts, urls, amounts là các mảng), evidence (array object gồm text, reason).
"""
    return chat_json_completion([
        {"role": "system", "content": TEXT_SYSTEM_PROMPT},
        {"role": "user", "content": prompt},
    ])
