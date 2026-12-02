
from fastapi import APIRouter, HTTPException

from app.storage.memory import cases_db
from app.models.schemas import ContextAnalysisResponse
from app.services.context_service import analyze_context

router = APIRouter()


@router.post(
    "/cases/{case_id}/context",
    response_model=ContextAnalysisResponse
)
def analyze_case_context(case_id: str):

    # =====================================
    # 1. CHECK CASE
    # =====================================

    if case_id not in cases_db:
        raise HTTPException(
            status_code=404,
            detail="Case not found"
        )

    case = cases_db[case_id]

    # =====================================
    # 2. GET OCR RESULT
    # =====================================

    ocr_result = case.get("ocr_analysis")

    if not ocr_result or not ocr_result.get("success"):
        raise HTTPException(
            status_code=400,
            detail="No successful OCR result found."
        )

    # =====================================
    # 3. GET OCR TEXT
    # =====================================

    # Prefer extracted_text from OCR response.
    # Keep text as fallback for older stored cases.

    extracted_text = (
        ocr_result.get("extracted_text")
        or ocr_result.get("text")
        or ""
    )

    if not isinstance(extracted_text, str):
        raise HTTPException(
            status_code=400,
            detail="OCR text must be a string."
        )

    if not extracted_text.strip():
        raise HTTPException(
            status_code=400,
            detail="OCR text is empty."
        )

    print("\n=== DEBUG CONTEXT INPUT ===")
    print("CASE ID:", case_id)
    print("OCR TEXT LENGTH:", len(extracted_text))
    print("OCR TEXT PREVIEW:", extracted_text[:500])

    # =====================================
    # 4. RUN CONTEXT ANALYSIS
    # =====================================

    try:
        context_result = analyze_context(extracted_text)

    except Exception as e:
        print("\n=== CONTEXT ANALYSIS ERROR ===")
        print(repr(e))

        raise HTTPException(
            status_code=500,
            detail=f"Context analysis failed: {str(e)}"
        )

    # =====================================
    # 5. SAVE ANALYSIS
    # =====================================

    case["context_analysis"] = context_result

    # =====================================
    # 6. BUILD RESPONSE
    # =====================================

    response_data = {
        "success": True,
        "case_id": case_id,
        "extracted_text": context_result.get(
            "extracted_text",
            extracted_text
        ),
        "risk_level": context_result["risk_level"],
        "summary": context_result["summary"],
        "primitives": context_result["primitives"],
        "entities": context_result["entities"],
        "evidence": context_result["evidence"]
    }

    return response_data
