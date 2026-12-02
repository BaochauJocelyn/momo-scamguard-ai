from typing import Optional

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from app.storage.memory import cases_db
from app.services.payment_service import analyze_payment

router = APIRouter()

PLACEHOLDERS = {"", "string", "null", "none"}


class PaymentExpectation(BaseModel):
    expected_amount: Optional[int] = None
    expected_account: Optional[str] = None
    expected_recipient_name: Optional[str] = None


def _clean_expectation(exp: Optional[PaymentExpectation]) -> Optional[dict]:
    """Bỏ các giá trị mẫu mà Swagger tự điền (0, 'string', rỗng)."""
    if exp is None:
        return None
    data = {}
    if exp.expected_amount and exp.expected_amount > 0:
        data["expected_amount"] = exp.expected_amount
    for key in ("expected_account", "expected_recipient_name"):
        value = getattr(exp, key)
        if value and value.strip().lower() not in PLACEHOLDERS:
            data[key] = value.strip()
    return data or None


@router.post("/cases/{case_id}/payment")
def analyze_case_payment(
    case_id: str,
    expectation: Optional[PaymentExpectation] = None,
):
    case = cases_db.get(case_id)
    if case is None:
        raise HTTPException(status_code=404, detail="Case not found")

    context = case.get("context_analysis")
    if not context:
        raise HTTPException(status_code=400, detail="No context analysis found.")

    ocr = case.get("ocr_analysis") or {}
    result = analyze_payment(
        {**context, "extracted_text": ocr.get("text", "")},
        _clean_expectation(expectation),
    )

    case["payment_analysis"] = result
    return {"success": True, "data": result}