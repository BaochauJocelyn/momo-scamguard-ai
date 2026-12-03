export type RiskLevel = "LOW" | "MEDIUM" | "HIGH" | "INSUFFICIENT";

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

export type ManualPaymentField = {
  field: "recipient" | "account" | "amount" | string;
  label: string;
  expected_value: string;
  entered_value: string;
  status: "MATCH" | "MISMATCH" | "INSUFFICIENT_DATA" | string;
};

export type ManualPaymentComparison = {
  fields: ManualPaymentField[];
  bank_verification: string;
  mismatch_count: number;
  checked_count: number;
};

export type PaymentAnalysis = {
  amount_status: string;
  recipient_status: string;
  purpose_status: string;
  risk_level: RiskLevel;
  findings: string[];
  detected_amounts_vnd: number[];
  detected_accounts: string[];
  manual_comparison?: ManualPaymentComparison;
};

export type PaymentInput = {
  expected_recipient_name?: string;
  expected_account?: string;
  expected_amount?: string;
  entered_recipient_name?: string;
  entered_account?: string;
  entered_amount?: string;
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
  (process.env.NODE_ENV === "production" ? "" : "http://127.0.0.1:8000")
).replace(/\/$/, "");

function ensureApiUrl(): string {
  if (!API_URL) {
    throw new Error("Website chưa được cấu hình NEXT_PUBLIC_API_URL. Hãy thêm URL Backend trong Vercel Environment Variables.");
  }
  return API_URL;
}

async function readResponse<T>(response: Response, fallback: string): Promise<T> {
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(
      typeof data.detail === "string" ? data.detail : `${fallback} (HTTP ${response.status}).`
    );
  }
  return data as T;
}

export async function uploadImages(files: File[], text = ""): Promise<UploadResponse> {
  if (files.length === 0) throw new Error("Hiện tại hệ thống cần ít nhất một ảnh.");
  if (files.length > 5) throw new Error("Chỉ được tải lên tối đa 5 ảnh.");

  const formData = new FormData();
  files.forEach((file) => formData.append("files", file));
  if (text.trim()) formData.append("text", text.trim());

  let response: Response;
  try {
    response = await fetch(`${ensureApiUrl()}/api/cases/upload`, {
      method: "POST",
      body: formData,
    });
  } catch {
    throw new Error("Không thể kết nối Backend. Hãy kiểm tra URL và trạng thái dịch vụ FastAPI.");
  }
  return readResponse<UploadResponse>(response, "Upload thất bại");
}

export async function analyzeContext(caseId: string): Promise<ContextResult> {
  if (!caseId) throw new Error("Thiếu Case ID để phân tích Context.");
  let response: Response;
  try {
    response = await fetch(`${ensureApiUrl()}/api/v1/cases/${encodeURIComponent(caseId)}/context`, {
      method: "POST",
      cache: "no-store",
    });
  } catch {
    throw new Error("Không thể kết nối Backend để lấy Scam Context AI.");
  }
  return readResponse<ContextResult>(response, "Không thể phân tích Context");
}

export async function analyzePayment(caseId: string, payload: PaymentInput): Promise<PaymentAnalysis> {
  if (!caseId) throw new Error("Thiếu Case ID để phân tích Payment.");
  let response: Response;
  try {
    response = await fetch(`${ensureApiUrl()}/api/v1/cases/${encodeURIComponent(caseId)}/payment`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
  } catch {
    throw new Error("Không thể kết nối Backend để phân tích Payment Consistency.");
  }
  const envelope = await readResponse<{ success: boolean; data: PaymentAnalysis }>(response, "Không thể phân tích Payment");
  if (!envelope.data) throw new Error("Backend không trả về kết quả Payment hợp lệ.");
  return envelope.data;
}

export async function analyzeNetwork(caseId: string): Promise<NetworkAnalysis> {
  if (!caseId) throw new Error("Thiếu Case ID để phân tích Network.");
  let response: Response;
  try {
    response = await fetch(`${ensureApiUrl()}/api/v1/cases/${encodeURIComponent(caseId)}/network`, {
      method: "POST",
      cache: "no-store",
    });
  } catch {
    throw new Error("Không thể kết nối Backend để phân tích Scam Network.");
  }
  const envelope = await readResponse<{ success: boolean; data: NetworkAnalysis }>(response, "Không thể phân tích Network");
  if (!envelope.data) throw new Error("Backend không trả về kết quả Network hợp lệ.");
  return envelope.data;
}

export async function getReport(caseId: string): Promise<ReportResponse> {
  if (!caseId) throw new Error("Thiếu Case ID để lấy báo cáo.");
  let response: Response;
  try {
    response = await fetch(`${ensureApiUrl()}/api/v1/cases/${encodeURIComponent(caseId)}/report`, {
      method: "GET",
      cache: "no-store",
    });
  } catch {
    throw new Error("Không thể kết nối Backend để lấy báo cáo.");
  }
  return readResponse<ReportResponse>(response, "Không thể lấy báo cáo");
}
