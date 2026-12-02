
import {
  CheckCircle2,
  AlertTriangle,
  CircleHelp,
  XCircle,
  Wallet,
  UserRound,
  FileText,
  ArrowRightLeft,
  Building2,
  CreditCard,
  Info,
} from "lucide-react";

import type {
  PaymentAnalysis,
  PaymentCheckStatus,
} from "@/types/payment";

// ==========================================
// 1. COMPONENT PROPS
// ==========================================

type Props = {
  data: PaymentAnalysis;
};

// ==========================================
// 2. FORMAT CURRENCY
// ==========================================

function formatCurrency(amount: number | null): string {
  if (amount === null || amount === undefined) {
    return "No data available";
  }

  return (
    new Intl.NumberFormat("vi-VN").format(amount) + " VND"
  );
}

// ==========================================
// 3. FORMAT ACCOUNT NUMBER
// ==========================================

function maskAccountNumber(
  accountNumber: string | null | undefined
): string {
  if (!accountNumber) {
    return "Not provided";
  }

  if (accountNumber.length <= 4) {
    return accountNumber;
  }

  return `•••• ${accountNumber.slice(-4)}`;
}

// ==========================================
// 4. STATUS CONFIGURATION
// ==========================================

function getStatusConfig(status: PaymentCheckStatus) {
  switch (status) {
    case "MATCH":
      return {
        label: "Match",
        className: "bg-emerald-100 text-emerald-700",
        icon: CheckCircle2,
      };

    case "MISMATCH":
      return {
        label: "Mismatch",
        className: "bg-red-100 text-red-700",
        icon: XCircle,
      };

    case "UNVERIFIED":
      return {
        label: "Unverified",
        className: "bg-amber-100 text-amber-700",
        icon: AlertTriangle,
      };

    case "INSUFFICIENT_DATA":
      return {
        label: "Insufficient Data",
        className: "bg-slate-100 text-slate-600",
        icon: CircleHelp,
      };

    default:
      return {
        label: "Unknown",
        className: "bg-slate-100 text-slate-600",
        icon: CircleHelp,
      };
  }
}

// ==========================================
// 5. OVERALL STATUS CONFIGURATION
// ==========================================

function getOverallStatus(status: PaymentAnalysis["overall_status"]) {
  switch (status) {
    case "CONSISTENT":
      return {
        label: "Consistent",
        description:
          "No inconsistency was detected in the available payment information.",
        className: "bg-emerald-100 text-emerald-700",
      };

    case "NEEDS_VERIFICATION":
      return {
        label: "Needs Verification",
        description:
          "Some payment information requires further verification before proceeding.",
        className: "bg-amber-100 text-amber-700",
      };

    case "INSUFFICIENT_DATA":
      return {
        label: "Insufficient Data",
        description:
          "There is not enough information to complete the payment consistency analysis.",
        className: "bg-slate-100 text-slate-600",
      };
  }
}

// ==========================================
// 6. COMPARISON ITEM
// ==========================================

function ComparisonField({
  label,
  agreed,
  actual,
  status,
}: {
  label: string;
  agreed: string;
  actual: string;
  status: PaymentCheckStatus;
}) {
  const config = getStatusConfig(status);
  const StatusIcon = config.icon;

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4">

      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">

        <h4 className="font-semibold text-slate-800">
          {label}
        </h4>

        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${config.className}`}
        >
          <StatusIcon size={14} />
          {config.label}
        </span>

      </div>

      <div className="grid gap-3 sm:grid-cols-2">

        <div className="rounded-lg bg-slate-50 p-3">
          <p className="text-xs text-slate-500">
            Agreed Information
          </p>

          <p className="mt-2 break-words text-sm font-semibold text-slate-800">
            {agreed || "Not provided"}
          </p>
        </div>

        <div className="rounded-lg bg-slate-50 p-3">
          <p className="text-xs text-slate-500">
            Actual Payment Information
          </p>

          <p className="mt-2 break-words text-sm font-semibold text-slate-800">
            {actual || "Not provided"}
          </p>
        </div>

      </div>
    </div>
  );
}

// ==========================================
// 7. PAYMENT COMPARISON COMPONENT
// ==========================================

export default function PaymentComparison({ data }: Props) {

  const overall = getOverallStatus(data.overall_status);

  const agreedRecipient = data.agreed.recipient;
  const actualRecipient = data.actual.recipient;

  const recipientAgreed = agreedRecipient?.name ?? null;
  const recipientActual = actualRecipient?.name ?? null;

  // ========================================
  // RENDER
  // ========================================

  return (
    <div className="space-y-6">

      {/* ================================== */}
      {/* 1. OVERALL PAYMENT STATUS */}
      {/* ================================== */}

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">

        <div className="flex flex-wrap items-start justify-between gap-4">

          <div>
            <div className="flex items-center gap-2">
              <Wallet className="text-blue-600" size={22} />

              <h2 className="text-xl font-bold text-slate-900">
                Payment Consistency
              </h2>
            </div>

            <p className="mt-2 text-sm text-slate-500">
              Case ID: {data.case_id}
            </p>
          </div>

          <span
            className={`rounded-full px-4 py-2 text-sm font-semibold ${overall.className}`}
          >
            {overall.label}
          </span>

        </div>

        <p className="mt-5 leading-7 text-slate-600">
          {overall.description}
        </p>

      </section>

      {/* ================================== */}
      {/* 2. PAYMENT AMOUNT OVERVIEW */}
      {/* ================================== */}

      <section className="grid gap-4 md:grid-cols-2">

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">

          <div className="flex items-center gap-2 text-slate-500">
            <Wallet size={18} />

            <p className="text-sm font-medium">
              Agreed Amount
            </p>
          </div>

          <h3 className="mt-4 text-2xl font-bold text-slate-900">
            {formatCurrency(data.agreed.amount)}
          </h3>

          <p className="mt-2 text-xs text-slate-500">
            Amount extracted from the conversation
          </p>

        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">

          <div className="flex items-center gap-2 text-slate-500">
            <CreditCard size={18} />

            <p className="text-sm font-medium">
              Actual Payment Amount
            </p>
          </div>

          <h3 className="mt-4 text-2xl font-bold text-slate-900">
            {formatCurrency(data.actual.amount)}
          </h3>

          <p className="mt-2 text-xs text-slate-500">
            Source: {data.actual.source}
          </p>

        </div>

      </section>

      {/* ================================== */}
      {/* 3. RECIPIENT INFORMATION */}
      {/* ================================== */}

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">

        <div className="mb-5 flex items-center gap-2">
          <UserRound className="text-blue-600" size={21} />

          <h2 className="text-lg font-bold text-slate-900">
            Recipient Information
          </h2>
        </div>

        <div className="grid gap-4 md:grid-cols-2">

          {/* AGREED RECIPIENT */}

          <div className="rounded-xl bg-slate-50 p-4">

            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Agreed Recipient
            </p>

            <h3 className="mt-3 font-bold text-slate-900">
              {recipientAgreed ?? "Not provided"}
            </h3>

            <div className="mt-4 space-y-3">

              <div className="flex items-center gap-2 text-sm text-slate-600">
                <Building2 size={16} />

                {agreedRecipient?.bank_name ?? "Bank not provided"}
              </div>

              <div className="flex items-center gap-2 text-sm text-slate-600">
                <CreditCard size={16} />

                {maskAccountNumber(
                  agreedRecipient?.account_number
                )}
              </div>

            </div>

          </div>

          {/* ACTUAL RECIPIENT */}

          <div className="rounded-xl bg-slate-50 p-4">

            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Actual Payment Recipient
            </p>

            <h3 className="mt-3 font-bold text-slate-900">
              {recipientActual ?? "Not provided"}
            </h3>

            <div className="mt-4 space-y-3">

              <div className="flex items-center gap-2 text-sm text-slate-600">
                <Building2 size={16} />

                {actualRecipient?.bank_name ?? "Bank not provided"}
              </div>

              <div className="flex items-center gap-2 text-sm text-slate-600">
                <CreditCard size={16} />

                {maskAccountNumber(
                  actualRecipient?.account_number
                )}
              </div>

            </div>

          </div>

        </div>

      </section>

      {/* ================================== */}
      {/* 4. CONSISTENCY ANALYSIS */}
      {/* ================================== */}

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">

        <div className="mb-5 flex items-center gap-2">

          <ArrowRightLeft
            className="text-blue-600"
            size={21}
          />

          <h2 className="text-lg font-bold text-slate-900">
            Consistency Analysis
          </h2>

        </div>

        <div className="space-y-4">

          {/* AMOUNT */}

          <ComparisonField
            label="Amount Consistency"
            agreed={formatCurrency(data.agreed.amount)}
            actual={formatCurrency(data.actual.amount)}
            status={data.checks.amount.status}
          />

          {/* RECIPIENT */}

          <ComparisonField
            label="Recipient Consistency"
            agreed={recipientAgreed ?? "Not provided"}
            actual={recipientActual ?? "Not provided"}
            status={data.checks.recipient.status}
          />

          {/* PURPOSE */}

          <ComparisonField
            label="Payment Purpose"
            agreed={data.agreed.purpose ?? "Not provided"}
            actual={data.actual.purpose ?? "Not provided"}
            status={data.checks.purpose.status}
          />

        </div>

      </section>

      {/* ================================== */}
      {/* 5. DETECTED INCONSISTENCIES */}
      {/* ================================== */}

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">

        <div className="mb-5 flex items-center gap-2">

          <FileText className="text-blue-600" size={21} />

          <h2 className="text-lg font-bold text-slate-900">
            Analysis Details
          </h2>

        </div>

        <div className="space-y-4">

          {[
            {
              label: "Amount",
              result: data.checks.amount,
            },
            {
              label: "Recipient",
              result: data.checks.recipient,
            },
            {
              label: "Payment Purpose",
              result: data.checks.purpose,
            },
          ].map(({ label, result }) => {

            const config = getStatusConfig(result.status);
            const StatusIcon = config.icon;

            return (
              <div
                key={label}
                className="rounded-xl border border-slate-200 p-4"
              >

                <div className="flex flex-wrap items-center justify-between gap-2">

                  <h3 className="font-semibold text-slate-800">
                    {label}
                  </h3>

                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${config.className}`}
                  >
                    <StatusIcon size={14} />
                    {config.label}
                  </span>

                </div>

                <p className="mt-3 text-sm leading-6 text-slate-600">
                  {result.explanation}
                </p>

              </div>
            );
          })}

        </div>

      </section>

      {/* ================================== */}
      {/* 6. INFORMATION NOTICE */}
      {/* ================================== */}

      <section className="rounded-xl border border-blue-200 bg-blue-50 p-4">

        <div className="flex items-center gap-2 text-blue-800">

          <Info size={19} />

          <h3 className="font-semibold">
            Important Information
          </h3>

        </div>

        <p className="mt-2 text-sm leading-6 text-blue-700">
          A mismatch between payment information and the agreed
          terms does not automatically indicate fraudulent
          activity. Verify the recipient and transaction details
          through an independent channel before making a payment.
        </p>

      </section>

    </div>
  );
}
