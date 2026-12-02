
from pydantic import BaseModel, Field
from typing import Optional, List

from app.models.enums import RiskLevel, Severity


# ==============================
# CASE SCHEMA
# ==============================

class CaseCreate(BaseModel):
    description: str


# ==============================
# UPLOAD + OCR SCHEMA
# ==============================

class UploadResponse(BaseModel):
    case_id: str
    status: str

    # Giữ filename để tương thích Frontend cũ
    filename: str

    # Thông tin hỗ trợ nhiều ảnh
    filenames: List[str] = Field(default_factory=list)
    image_count: int = 1

    extracted_text: str
    language: str
    confidence: Optional[float] = None
    total_lines: int
    message: str


# ==============================
# CONTEXT ANALYSIS SCHEMAS
# ==============================

class Primitive(BaseModel):
    name: str
    description: str
    severity: Severity


class EntityCollection(BaseModel):
    phone_numbers: List[str] = Field(default_factory=list)
    bank_accounts: List[str] = Field(default_factory=list)
    urls: List[str] = Field(default_factory=list)
    amounts: List[str] = Field(default_factory=list)


class Evidence(BaseModel):
    text: str
    reason: str


class ContextAnalysisResponse(BaseModel):
    success: bool = True
    case_id: str
    extracted_text: str
    risk_level: RiskLevel
    summary: str
    primitives: List[Primitive] = Field(default_factory=list)
    entities: EntityCollection = Field(default_factory=EntityCollection)
    evidence: List[Evidence] = Field(default_factory=list)


# ==============================
# PAYMENT ANALYSIS SCHEMAS
# ==============================

class PaymentAnalysisResponse(BaseModel):
    success: bool = True
    case_id: str
    amount_status: str = "UNKNOWN"
    recipient_status: str = "UNKNOWN"
    purpose_status: str = "UNKNOWN"
    risk_level: RiskLevel = RiskLevel.INSUFFICIENT
    findings: List[str] = Field(default_factory=list)


# ==============================
# NETWORK ANALYSIS SCHEMAS
# ==============================

class NetworkEntity(BaseModel):
    entity_type: str
    value: str
    source: str = "extracted_text"


class NetworkRelationship(BaseModel):
    source: str
    target: str
    relationship_type: str
    evidence: str


class NetworkAnalysisResponse(BaseModel):
    success: bool = True
    case_id: str
    entity_status: str = "UNKNOWN"
    related_entities: List[NetworkEntity] = Field(default_factory=list)
    relationships: List[NetworkRelationship] = Field(default_factory=list)
    findings: List[str] = Field(default_factory=list)


# ==============================
# FINAL ASSESSMENT SCHEMA
# ==============================

class FinalAssessment(BaseModel):
    risk_level: RiskLevel
    summary: str
    reasons: List[str] = Field(default_factory=list)
    recommendations: List[str] = Field(default_factory=list)


# ==============================
# REPORT RESPONSE SCHEMA
# ==============================

class ReportResponse(BaseModel):
    case_id: str
    context_analysis: Optional[ContextAnalysisResponse] = None
    payment_analysis: Optional[PaymentAnalysisResponse] = None
    network_analysis: Optional[NetworkAnalysisResponse] = None
    final_assessment: Optional[FinalAssessment] = None
