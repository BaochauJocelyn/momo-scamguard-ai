
export type PaymentCheckStatus =
  | "MATCH"
  | "MISMATCH"
  | "UNVERIFIED"
  | "INSUFFICIENT_DATA";

export type PaymentOverallStatus =
  | "CONSISTENT"
  | "NEEDS_VERIFICATION"
  | "INSUFFICIENT_DATA";

export type PaymentSource =
  | "QR"
  | "OCR"
  | "MANUAL";

export interface PaymentRecipient {
  name: string | null;
  bank_name: string | null;
  account_number: string | null;
}

export interface AgreedPayment {
  amount: number | null;
  recipient: PaymentRecipient | null;
  purpose: string | null;
}

export interface ActualPayment {
  amount: number | null;
  recipient: PaymentRecipient | null;
  purpose: string | null;
  source: PaymentSource;
}

export interface ConsistencyCheck {
  status: PaymentCheckStatus;
  expected: string | null;
  actual: string | null;
  explanation: string;
}

export interface PaymentAnalysis {
  case_id: string;
  currency: "VND";

  overall_status: PaymentOverallStatus;

  agreed: AgreedPayment;
  actual: ActualPayment;

  checks: {
    amount: ConsistencyCheck;
    recipient: ConsistencyCheck;
    purpose: ConsistencyCheck;
  };
}
