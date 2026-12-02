from fastapi import APIRouter, HTTPException

from app.storage.memory import cases_db
from app.services.payment_service import analyze_payment
from app.services.graph_service import find_related_entities
from app.services.risk_service import calculate_risk

router = APIRouter()


@router.get("/cases/{case_id}/report")
def get_report(case_id: str):
    case = cases_db.get(case_id)
    if case is None:
        raise HTTPException(status_code=404, detail="Case not found")

    context = case.get("context_analysis")
    if not context:
        raise HTTPException(status_code=400, detail="No context analysis found.")

    # Tự chạy các bước chưa có
    if case.get("payment_analysis") is None:
        ocr = case.get("ocr_analysis") or {}
        case["payment_analysis"] = analyze_payment(
            {**context, "extracted_text": ocr.get("text", "")}
        )

    if case.get("network_analysis") is None:
        case["network_analysis"] = find_related_entities(
            context.get("entities") or {}
        )

    case["final_assessment"] = calculate_risk(
        context,
        case["payment_analysis"],
        case["network_analysis"],
    )

    return {
        "case_id": case_id,
        "context_analysis": case["context_analysis"],
        "payment_analysis": case["payment_analysis"],
        "network_analysis": case["network_analysis"],
        "final_assessment": case["final_assessment"],
    }