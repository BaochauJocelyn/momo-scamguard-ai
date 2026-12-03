from fastapi import APIRouter, HTTPException

from app.storage.memory import cases_db
from app.models.schemas import ContextAnalysisResponse

router = APIRouter()


@router.post("/cases/{case_id}/context", response_model=ContextAnalysisResponse)
def analyze_case_context(case_id: str):
    """Return the context analysis already performed in the upload Vision request.

    This avoids charging for a second model call on the same evidence.
    """
    case = cases_db.get(case_id)
    if case is None:
        raise HTTPException(status_code=404, detail="Không tìm thấy hồ sơ.")
    context = case.get("context_analysis")
    if not context:
        raise HTTPException(status_code=409, detail="Hồ sơ chưa có kết quả Scam Context AI.")
    return context
