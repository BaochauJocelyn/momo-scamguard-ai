from typing import Optional

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from app.storage.memory import cases_db
from app.services.payment_service import analyze_payment

router = APIRouter()
PLACEHOLDERS = {"", "string", "null", "none"}


class PaymentExpectation(BaseModel):
    expected_amount: Optional[str] = None
    expected_account: Optional[str] = None
    expected_recipient_name: Optional[str] = None
    entered_amount: Optional[str] = None
    entered_account: Optional[str] = None
    entered_recipient_name: Optional[str] = None


def _clean_expectation(exp: Optional[PaymentExpectation]) -> Optional[dict]:
    if exp is None:
        return None
    data = {}
    for key in ("expected_amount", "entered_amount"):
        value = getattr(exp, key)
        if value is not None and str(value).strip() and str(value).strip().lower() not in PLACEHOLDERS:
            data[key] = str(value).strip()
    for key in ("expected_account", "expected_recipient_name", "entered_account", "entered_recipient_name"):
        value = getattr(exp, key)
        if value and value.strip().lower() not in PLACEHOLDERS:
            data[key] = value.strip()
    return data or None


@router.post("/cases/{case_id}/payment")
def analyze_case_payment(case_id: str, expectation: Optional[PaymentExpectation] = None):
    case = cases_db.get(case_id)
    if case is None:
        raise HTTPException(status_code=404, detail="Không tìm thấy hồ sơ.")
    context = case.get("context_analysis")
    if not context:
        raise HTTPException(status_code=409, detail="Hồ sơ chưa có kết quả Scam Context AI.")

    result = analyze_payment(context, _clean_expectation(expectation))
    case["payment_analysis"] = result
    # The final assessment is recalculated by GET /report using this updated payment result.
    case["final_assessment"] = None
    return {"success": True, "data": result}
