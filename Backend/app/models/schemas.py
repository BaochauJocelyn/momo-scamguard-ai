from typing import List, Optional
from pydantic import BaseModel, Field
from app.models.enums import RiskLevel, Severity


class CaseCreate(BaseModel):
    description: str


class UploadResponse(BaseModel):
    case_id: str
    status: str
    filename: str
    filenames: List[str] = Field(default_factory=list)
    image_count: int = 1
    extracted_text: str
    language: str
    confidence: Optional[float] = None
    total_lines: int
    message: str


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


class PaymentFieldComparison(BaseModel):
    field: str
    label: str
    expected_value: str = ""
    entered_value: str = ""
    status: str


class ManualPaymentComparison(BaseModel):
    fields: List[PaymentFieldComparison] = Field(default_factory=list)
    bank_verification: str = "UNVERIFIED"
    mismatch_count: int = 0
    checked_count: int = 0


class PaymentAnalysisResponse(BaseModel):
    success: bool = True
    case_id: str
    amount_status: str = "UNKNOWN"
    recipient_status: str = "UNKNOWN"
    purpose_status: str = "UNKNOWN"
    risk_level: RiskLevel = RiskLevel.INSUFFICIENT
    findings: List[str] = Field(default_factory=list)
    detected_amounts_vnd: List[int] = Field(default_factory=list)
    detected_accounts: List[str] = Field(default_factory=list)
    manual_comparison: Optional[ManualPaymentComparison] = None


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


class FinalAssessment(BaseModel):
    risk_level: RiskLevel
    summary: str
    reasons: List[str] = Field(default_factory=list)
    recommendations: List[str] = Field(default_factory=list)


class ReportResponse(BaseModel):
    case_id: str
    context_analysis: Optional[ContextAnalysisResponse] = None
    payment_analysis: Optional[PaymentAnalysisResponse] = None
    network_analysis: Optional[NetworkAnalysisResponse] = None
    final_assessment: Optional[FinalAssessment] = None
