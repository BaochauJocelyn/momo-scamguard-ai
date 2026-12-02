export type DemoMode = "demo" | "real";

export interface StoredUploadFile {
  id: string;
  name: string;
  size: number;
  type: string;
  lastModified: number;
  file: File;
}

export type FieldMatchStatus =
  | "MATCH"
  | "MISMATCH"
  | "INSUFFICIENT_DATA";

export interface PaymentFieldResult {
  field: "recipient" | "account" | "amount";
  label: string;
  expectedValue: string;
  enteredValue: string;
  status: FieldMatchStatus;
}

export interface StoredPaymentReview {
  expectedRecipient: string;
  expectedAccount: string;
  expectedAmount: string;
  enteredRecipient: string;
  enteredAccount: string;
  enteredAmount: string;
  results: PaymentFieldResult[];
  bankVerification: "UNVERIFIED";
  reviewedAt: string;
}

export interface StoredUploadCase {
  caseId: string;
  mode: DemoMode;
  createdAt: string;
  conversationText: string;
  files: StoredUploadFile[];
  paymentReview?: StoredPaymentReview;
}

export interface DemoNetworkEntity {
  id: string;
  label: string;
  type: "phone" | "bank_account" | "url" | "report";
  description: string;
  x: number;
  y: number;
}

export interface DemoNetworkEdge {
  id: string;
  source: string;
  target: string;
  relationship: string;
}
