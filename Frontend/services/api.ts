

export type RiskLevel =
  | "LOW"
  | "MEDIUM"
  | "HIGH"
  | "INSUFFICIENT";

export type Primitive = {
  name: string;
  description: string;
  severity: string;
};

export type Evidence = {
  text: string;
  reason: string;
};

export type Entities = {
  phone_numbers: string[];
  bank_accounts: string[];
  urls: string[];
  amounts: string[];
};

export type ContextResult = {
  case_id?: string;
  extracted_text?: string;
  risk_level: RiskLevel;
  summary: string;
  primitives: Primitive[];
  evidence: Evidence[];
  entities?: Entities;
};

export type UploadResponse = {
  case_id: string;
  status: string;
  filename: string;
  filenames: string[];
  image_count: number;
  extracted_text: string;
  language: string;
  confidence: number | null;
  total_lines: number;
  message: string;
};

export type PaymentAnalysis = {
  amount_status: string;
  recipient_status: string;
  purpose_status: string;
  risk_level: RiskLevel;
  findings: string[];
  detected_amounts_vnd: number[];
  detected_accounts: string[];
};

export type RelatedEntity = {
  entity_type: string;
  value: string;
  source: string;
};

export type NetworkRelationship = {
  source: string;
  target: string;
  relationship_type: string;
  evidence: string;
};

export type NetworkAnalysis = {
  entity_status: string;
  related_entities: RelatedEntity[];
  relationships: NetworkRelationship[];
  findings: string[];
};

export type FinalAssessment = {
  risk_level: RiskLevel;
  summary: string;
  reasons: string[];
  recommendations: string[];
  components: {
    context: RiskLevel;
    payment: RiskLevel | null;
    network: string | null;
  };
};

export type ReportResponse = {
  case_id: string;
  context_analysis: ContextResult;
  payment_analysis: PaymentAnalysis;
  network_analysis: NetworkAnalysis;
  final_assessment: FinalAssessment;
};

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL ||
  "http://127.0.0.1:8000"
).replace(/\/$/, "");

function normalizeRiskLevel(value: unknown): RiskLevel {
  const level = String(value ?? "").trim().toUpperCase();

  switch (level) {
    case "LOW":
      return "LOW";
    case "MEDIUM":
      return "MEDIUM";
    case "HIGH":
      return "HIGH";
    case "INSUFFICIENT":
    case "INSUFFICIENT_EVIDENCE":
      return "INSUFFICIENT";
    default:
      return "INSUFFICIENT";
  }
}

export async function uploadImages(
  files: File[],
  text: string = ""
): Promise<UploadResponse> {
  if (files.length === 0) {
    throw new Error("Hiện tại hệ thống cần ít nhất một ảnh.");
  }

  if (files.length > 5) {
    throw new Error("Chỉ được tải lên tối đa 5 ảnh.");
  }

  const formData = new FormData();

  files.forEach((file) => {
    formData.append("files", file);
  });

  if (text.trim()) {
    formData.append("text", text.trim());
  }

  let response: Response;

  try {
    response = await fetch(`${API_URL}/api/cases/upload`, {
      method: "POST",
      body: formData,
    });
  } catch {
    throw new Error(
      "Không thể kết nối Backend. Hãy kiểm tra server FastAPI."
    );
  }

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(
      typeof data.detail === "string"
        ? data.detail
        : `Upload thất bại (HTTP ${response.status}).`
    );
  }

  return data as UploadResponse;
}

export async function getReport(
  caseId: string
): Promise<ReportResponse> {
  if (!caseId) {
    throw new Error("Thiếu Case ID để lấy báo cáo.");
  }

  let response: Response;

  try {
    response = await fetch(
      `${API_URL}/api/v1/cases/${encodeURIComponent(caseId)}/report`,
      {
        method: "GET",
        cache: "no-store",
      }
    );
  } catch {
    throw new Error(
      "Không thể kết nối Backend để lấy báo cáo."
    );
  }

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(
      typeof data.detail === "string"
        ? data.detail
        : `Không thể lấy báo cáo (HTTP ${response.status}).`
    );
  }

  return data as ReportResponse;
}
