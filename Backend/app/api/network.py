from fastapi import APIRouter, HTTPException

from app.storage.memory import cases_db
from app.services.graph_service import find_related_entities

router = APIRouter()


@router.post("/cases/{case_id}/network")
def analyze_network(case_id: str):
    case = cases_db.get(case_id)
    if case is None:
        raise HTTPException(status_code=404, detail="Case not found")

    context = case.get("context_analysis") or {}
    result = find_related_entities(context.get("entities") or {})

    case["network_analysis"] = result
    return {"success": True, "data": result}