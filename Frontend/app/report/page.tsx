
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  FileChartColumnIncreasing,
  ShieldAlert,
} from "lucide-react";
import AppNavigation from "@/components/layout/AppNavigation";
import { getDemoUploadCase } from "@/services/uploadStorage";
import { getReport } from "@/services/api";
import type { StoredUploadCase } from "@/types/scamguard";
import type { ReportResponse } from "@/services/api";

function formatDate(value: string): string {
  return new Date(value).toLocaleString("vi-VN");
}

function riskLabel(value?: string | null): string {
  switch (value?.toUpperCase()) {
    case "HIGH":
      return "Rủi ro cao";
    case "MEDIUM":
      return "Rủi ro trung bình";
    case "LOW":
      return "Rủi ro thấp";
    default:
      return "Chưa đủ dữ liệu";
  }
}

function riskColor(value?: string | null): string {
  switch (value?.toUpperCase()) {
    case "HIGH":
      return "bg-red-100 text-red-800";
    case "MEDIUM":
      return "bg-amber-100 text-amber-800";
    case "LOW":
      return "bg-emerald-100 text-emerald-800";
    default:
      return "bg-slate-100 text-slate-700";
  }
}

function paymentStatusLabel(value?: string): string {
  switch (value) {
    case "DETECTED":
      return "Đã phát hiện";
    case "MATCH":
      return "Khớp";
    case "MISMATCH":
      return "Không khớp";
    case "NOT_FOUND":
      return "Không tìm thấy";
    case "SUSPICIOUS":
      return "Đáng nghi";
    case "UNKNOWN":
      return "Chưa xác định";
    default:
      return value || "Chưa có dữ liệu";
  }
}

function formatVND(value: number): string {
  return `${value.toLocaleString("vi-VN")} VND`;
}

export default function ReportPage() {
  const [caseData, setCaseData] = useState<StoredUploadCase | null>(null);
  const [report, setReport] = useState<ReportResponse | null>(null);
  const [error, setError] = useState("");
  const [reportError, setReportError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const caseId = sessionStorage.getItem("scamguard_active_case_id");

        if (!caseId) {
          setError("Chưa có hồ sơ hoạt động. Hãy bắt đầu tại trang Upload.");
          return;
        }

        const data = await getDemoUploadCase(caseId);

        if (!data) {
          setError("Không tìm thấy hồ sơ trong IndexedDB của trình duyệt này.");
          return;
        }

        if (cancelled) return;
        setCaseData(data);

        // Hồ sơ REAL: lấy báo cáo phân tích từ Backend.
        if (data.mode === "real") {
          try {
            const result = await getReport(caseId);
            if (!cancelled) setReport(result);
          } catch (err) {
            if (!cancelled) {
              setReportError(
                err instanceof Error
                  ? err.message
                  : "Không thể tải báo cáo từ Backend."
              );
            }
          }
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Không thể tải báo cáo."
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void load();

    return () => {
      cancelled = true;
    };
  }, []);

  const isReal = caseData?.mode === "real";

  const context = report?.context_analysis;
  const payment = report?.payment_analysis;
  const network = report?.network_analysis;
  const assessment = report?.final_assessment;

  const paymentResults = caseData?.paymentReview?.results ?? [];
  const mismatchCount = paymentResults.filter(
    (item) => item.status === "MISMATCH"
  ).length;
  const matchCount = paymentResults.filter(
    (item) => item.status === "MATCH"
  ).length;

  return (
    <>
      <AppNavigation />

      <main className="min-h-screen bg-slate-50 px-4 py-8 md:px-6">
        <div className="mx-auto max-w-6xl">
          <div className="mb-7 flex items-center gap-3">
            <div className="rounded-xl bg-blue-100 p-3 text-blue-700">
              <FileChartColumnIncreasing size={25} />
            </div>
            <div>
              <p className="text-sm font-semibold text-blue-600">
                SCAMGUARD AI
              </p>
              <h1 className="text-3xl font-bold text-slate-900">
                Unified Risk Report
              </h1>
            </div>
          </div>

          <p className="mb-6 max-w-3xl text-sm leading-6 text-slate-600">
            Báo cáo tổng hợp kết quả phân tích Context, Payment, Network và
            đánh giá rủi ro trên cùng một hồ sơ.
          </p>

          {loading && (
            <div className="rounded-xl border bg-white p-5 text-sm text-slate-600">
              Đang tải hồ sơ và kết quả phân tích...
            </div>
          )}

          {error && !loading && (
            <div className="flex gap-3 rounded-xl border border-amber-200 bg-amber-50 p-5 text-amber-900">
              <AlertCircle className="shrink-0" />
              <div>
                <p className="font-semibold">Chưa thể tạo báo cáo</p>
                <p className="mt-1 text-sm">{error}</p>
                <Link
                  href="/upload"
                  className="mt-3 inline-block text-sm font-semibold underline"
                >
                  Đến trang Upload
                </Link>
              </div>
            </div>
          )}

          {caseData && !loading && (
            <div className="space-y-6">
              {/* CASE OVERVIEW */}
              <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Mã hồ sơ
                    </p>
                    <h2 className="mt-2 break-all text-xl font-bold">
                      {caseData.caseId}
                    </h2>
                    <p className="mt-2 text-sm text-slate-500">
                      Ngày tạo: {formatDate(caseData.createdAt)}
                    </p>
                  </div>

                  {isReal ? (
                    <span className="rounded-full bg-emerald-100 px-3 py-1.5 text-xs font-semibold text-emerald-800">
                      REAL / BACKEND MODE
                    </span>
                  ) : (
                    <span className="rounded-full bg-amber-100 px-3 py-1.5 text-xs font-semibold text-amber-800">
                      DEMO MODE
                    </span>
                  )}
                </div>

                <div className="mt-5 grid gap-3 sm:grid-cols-3">
                  <div className="rounded-xl bg-slate-50 p-4">
                    <p className="text-xs text-slate-500">
                      Bằng chứng hình ảnh
                    </p>
                    <p className="mt-1 text-2xl font-bold">
                      {caseData.files.length}
                    </p>
                  </div>

                  <div className="rounded-xl bg-slate-50 p-4">
                    <p className="text-xs text-slate-500">
                      Hội thoại bổ sung
                    </p>
                    <p className="mt-1 text-2xl font-bold">
                      {caseData.conversationText.trim() ? "Có" : "Không"}
                    </p>
                  </div>

                  <div className="rounded-xl bg-slate-50 p-4">
                    <p className="text-xs text-slate-500">
                      Trạng thái phân tích
                    </p>
                    <p className="mt-1 text-sm font-bold">
                      {isReal
                        ? report
                          ? "Đã nhận báo cáo"
                          : "Đang chờ báo cáo"
                        : "Demo"}
                    </p>
                  </div>
                </div>
              </section>

              {/* BACKEND REPORT ERROR */}
              {reportError && isReal && (
                <div className="flex gap-3 rounded-xl border border-red-200 bg-red-50 p-5 text-red-800">
                  <AlertCircle className="shrink-0" />
                  <div>
                    <p className="font-semibold">
                      Không thể tải báo cáo Backend
                    </p>
                    <p className="mt-1 text-sm">{reportError}</p>
                  </div>
                </div>
              )}

              {/* REAL BACKEND REPORT */}
              {isReal && report && (
                <>
                  {/* CONTEXT */}
                  <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                    <h2 className="text-lg font-bold">
                      1. Scam Context AI
                    </h2>

                    <div className="mt-4">
                      <span
                        className={`rounded-full px-3 py-1.5 text-xs font-semibold ${riskColor(
                          context?.risk_level
                        )}`}
                      >
                        {riskLabel(context?.risk_level)}
                      </span>
                    </div>

                    <div className="mt-4 rounded-xl bg-slate-50 p-4">
                      <p className="font-semibold">Tóm tắt phân tích</p>
                      <p className="mt-2 text-sm leading-6 text-slate-700">
                        {context?.summary || "Chưa có tóm tắt."}
                      </p>
                    </div>

                    <h3 className="mb-3 mt-5 font-semibold">
                      Semantic Primitives
                    </h3>

                    {context?.primitives?.length ? (
                      <div className="grid gap-3 md:grid-cols-2">
                        {context.primitives.map((item, index) => (
                          <div
                            key={`${item.name}-${index}`}
                            className="rounded-xl border border-slate-200 p-4"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <p className="font-semibold">{item.name}</p>
                              <span
                                className={`rounded-full px-2.5 py-1 text-xs font-semibold ${riskColor(
                                  item.severity
                                )}`}
                              >
                                {item.severity}
                              </span>
                            </div>
                            <p className="mt-2 text-sm text-slate-600">
                              {item.description}
                            </p>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-slate-500">
                        Chưa phát hiện Semantic Primitives.
                      </p>
                    )}

                    <h3 className="mb-3 mt-5 font-semibold">
                      Entity Extraction
                    </h3>

                    <div className="grid gap-3 sm:grid-cols-2">
                      {(
                        [
                          ["Số điện thoại", context?.entities?.phone_numbers],
                          ["Tài khoản ngân hàng", context?.entities?.bank_accounts],
                          ["Đường dẫn URL", context?.entities?.urls],
                          ["Số tiền", context?.entities?.amounts],
                        ] as [string, string[] | undefined][]
                      ).map(([label, values]) => (
                        <div
                          key={label}
                          className="rounded-xl bg-slate-50 p-4"
                        >
                          <p className="text-sm font-semibold">{label}</p>
                          {values?.length ? (
                            <ul className="mt-2 space-y-1 text-sm text-slate-700">
                              {values.map((value, index) => (
                                <li key={`${value}-${index}`}>• {value}</li>
                              ))}
                            </ul>
                          ) : (
                            <p className="mt-2 text-sm text-slate-400">
                              Không phát hiện
                            </p>
                          )}
                        </div>
                      ))}
                    </div>

                    <h3 className="mb-3 mt-5 font-semibold">
                      Bằng chứng phân tích
                    </h3>

                    {context?.evidence?.length ? (
                      <div className="space-y-3">
                        {context.evidence.map((item, index) => (
                          <div
                            key={index}
                            className="rounded-xl border border-slate-200 p-4"
                          >
                            <p className="text-sm font-semibold">
                              “{item.text}”
                            </p>
                            <p className="mt-2 text-sm text-slate-600">
                              {item.reason}
                            </p>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-slate-500">
                        Chưa có bằng chứng phân tích.
                      </p>
                    )}

                    <h3 className="mb-2 mt-5 font-semibold">
                      Nội dung OCR / văn bản trích xuất
                    </h3>
                    <pre className="whitespace-pre-wrap break-words rounded-xl bg-slate-50 p-4 text-sm leading-6 text-slate-700">
                      {context?.extracted_text || "Không có văn bản OCR."}
                    </pre>
                  </section>

                  {/* PAYMENT */}
                  <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                    <h2 className="text-lg font-bold">
                      2. Payment Analysis
                    </h2>

                    {payment ? (
                      <>
                        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                          {[
                            ["Số tiền", payment.amount_status],
                            ["Người nhận", payment.recipient_status],
                            ["Mục đích", payment.purpose_status],
                            ["Mức rủi ro", riskLabel(payment.risk_level)],
                          ].map(([label, value]) => (
                            <div
                              key={label}
                              className="rounded-xl bg-slate-50 p-4"
                            >
                              <p className="text-xs text-slate-500">
                                {label}
                              </p>
                              <p className="mt-2 font-bold">
                                {label === "Mức rủi ro"
                                  ? value
                                  : paymentStatusLabel(value)}
                              </p>
                            </div>
                          ))}
                        </div>

                        <div className="mt-4 grid gap-3 sm:grid-cols-2">
                          <div className="rounded-xl bg-slate-50 p-4">
                            <p className="font-semibold">
                              Số tiền phát hiện (VND)
                            </p>
                            {payment.detected_amounts_vnd?.length ? (
                              <ul className="mt-2 space-y-1 text-sm text-slate-700">
                                {payment.detected_amounts_vnd.map(
                                  (amount, index) => (
                                    <li key={index}>
                                      • {formatVND(amount)}
                                    </li>
                                  )
                                )}
                              </ul>
                            ) : (
                              <p className="mt-2 text-sm text-slate-400">
                                Không phát hiện
                              </p>
                            )}
                          </div>

                          <div className="rounded-xl bg-slate-50 p-4">
                            <p className="font-semibold">
                              Tài khoản phát hiện
                            </p>
                            {payment.detected_accounts?.length ? (
                              <ul className="mt-2 space-y-1 text-sm text-slate-700">
                                {payment.detected_accounts.map(
                                  (account, index) => (
                                    <li key={index}>• {account}</li>
                                  )
                                )}
                              </ul>
                            ) : (
                              <p className="mt-2 text-sm text-slate-400">
                                Không phát hiện
                              </p>
                            )}
                          </div>
                        </div>

                        <h3 className="mb-2 mt-5 font-semibold">Findings</h3>
                        {payment.findings?.length ? (
                          <ul className="list-disc space-y-2 pl-5 text-sm text-slate-600">
                            {payment.findings.map((item, index) => (
                              <li key={index}>{item}</li>
                            ))}
                          </ul>
                        ) : (
                          <p className="text-sm text-slate-500">
                            Chưa có phát hiện.
                          </p>
                        )}
                      </>
                    ) : (
                      <p className="mt-3 text-sm text-slate-500">
                        Chưa có dữ liệu Payment.
                      </p>
                    )}
                  </section>

                  {/* NETWORK */}
                  <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                    <h2 className="text-lg font-bold">
                      3. Network Analysis
                    </h2>

                    <p className="mt-3 text-sm text-slate-600">
                      Trạng thái thực thể:{" "}
                      <strong>
                        {network?.entity_status || "INSUFFICIENT"}
                      </strong>
                    </p>

                    <h3 className="mb-3 mt-5 font-semibold">
                      Related Entities
                    </h3>

                    {network?.related_entities?.length ? (
                      <div className="grid gap-3 md:grid-cols-2">
                        {network.related_entities.map((entity, index) => (
                          <div
                            key={index}
                            className="rounded-xl border border-slate-200 p-4"
                          >
                            <p className="font-semibold">
                              {entity.entity_type}
                            </p>
                            <p className="mt-1 text-sm text-blue-700">
                              {entity.value}
                            </p>
                            <p className="mt-1 text-xs text-slate-500">
                              Nguồn: {entity.source}
                            </p>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-slate-500">
                        Chưa phát hiện thực thể liên quan.
                      </p>
                    )}

                    <h3 className="mb-3 mt-5 font-semibold">Relationships</h3>

                    {network?.relationships?.length ? (
                      <div className="space-y-3">
                        {network.relationships.map((item, index) => (
                          <div
                            key={index}
                            className="rounded-xl border border-slate-200 p-4 text-sm"
                          >
                            <p className="font-semibold">
                              {item.source} → {item.target}
                            </p>
                            <p className="mt-1 text-slate-600">
                              {item.relationship_type}
                            </p>
                            <p className="mt-1 text-xs text-slate-500">
                              {item.evidence}
                            </p>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-slate-500">
                        Chưa phát hiện mối quan hệ.
                      </p>
                    )}

                    <h3 className="mb-2 mt-5 font-semibold">
                      Network Findings
                    </h3>
                    {network?.findings?.length ? (
                      <ul className="list-disc space-y-2 pl-5 text-sm text-slate-600">
                        {network.findings.map((item, index) => (
                          <li key={index}>{item}</li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-sm text-slate-500">
                        Chưa có phát hiện mạng lưới.
                      </p>
                    )}

                    <p className="mt-4 text-xs leading-5 text-slate-500">
                      Việc các thực thể xuất hiện trong cùng một tin nhắn
                      không chứng minh chúng có mối quan hệ thực tế.
                    </p>
                  </section>

                  {/* FINAL ASSESSMENT */}
                  <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                    <h2 className="text-lg font-bold">
                      4. Final Assessment
                    </h2>

                    {assessment ? (
                      <>
                        <div className="mt-4 rounded-xl bg-slate-900 p-6 text-white">
                          <p className="text-sm text-slate-300">
                            Đánh giá rủi ro tổng hợp
                          </p>
                          <h3 className="mt-2 text-2xl font-bold">
                            {riskLabel(assessment.risk_level)}
                          </h3>
                          <p className="mt-3 text-sm leading-6 text-slate-200">
                            {assessment.summary}
                          </p>
                        </div>

                        <h3 className="mb-3 mt-5 font-semibold">
                          Risk Reasons
                        </h3>
                        {assessment.reasons?.length ? (
                          <ul className="list-disc space-y-2 pl-5 text-sm text-slate-600">
                            {assessment.reasons.map((item, index) => (
                              <li key={index}>{item}</li>
                            ))}
                          </ul>
                        ) : (
                          <p className="text-sm text-slate-500">
                            Chưa có lý do đánh giá.
                          </p>
                        )}

                        <h3 className="mb-3 mt-5 font-semibold">
                          Recommendations
                        </h3>
                        {assessment.recommendations?.length ? (
                          <ul className="list-disc space-y-2 pl-5 text-sm text-slate-600">
                            {assessment.recommendations.map((item, index) => (
                              <li key={index}>{item}</li>
                            ))}
                          </ul>
                        ) : (
                          <p className="text-sm text-slate-500">
                            Chưa có khuyến nghị.
                          </p>
                        )}

                        <h3 className="mb-3 mt-5 font-semibold">
                          Risk Components
                        </h3>
                        <div className="grid gap-3 sm:grid-cols-3">
                          {[
                            ["Context", assessment.components?.context],
                            ["Payment", assessment.components?.payment],
                            ["Network", assessment.components?.network],
                          ].map(([label, value]) => (
                            <div
                              key={label}
                              className="rounded-xl bg-slate-50 p-4"
                            >
                              <p className="text-xs text-slate-500">{label}</p>
                              <p className="mt-2 font-bold">
                                {value ? riskLabel(value) : "Chưa xác định"}
                              </p>
                            </div>
                          ))}
                        </div>
                      </>
                    ) : (
                      <p className="mt-3 text-sm text-slate-500">
                        Chưa có kết quả đánh giá rủi ro.
                      </p>
                    )}
                  </section>
                </>
              )}

              {/* DEMO REPORT - KEEP OLD BEHAVIOR */}
              {!isReal && (
                <>
                  <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                    <h2 className="text-lg font-bold">
                      Tổng hợp các module
                    </h2>

                    <div className="mt-4 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 p-4">
                        <div>
                          <p className="font-semibold">Scam Context AI</p>
                          <p className="mt-1 text-xs text-slate-500">
                            Đã nhận {caseData.files.length} ảnh; OCR và AI
                            chưa thực hiện.
                          </p>
                        </div>
                        <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">
                          Chưa phân tích
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 p-4">
                        <div>
                          <p className="font-semibold">Payment Consistency</p>
                          <p className="mt-1 text-xs text-slate-500">
                            {matchCount} trường khớp · {mismatchCount} trường
                            không khớp · Ngân hàng chưa xác minh.
                          </p>
                        </div>
                        <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">
                          {caseData.paymentReview
                            ? "Đã đối chiếu Demo"
                            : "Chưa đối chiếu"}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 p-4">
                        <div>
                          <p className="font-semibold">
                            Scam Network Intelligence
                          </p>
                          <p className="mt-1 text-xs text-slate-500">
                            Đồ thị minh họa; chưa truy vấn dữ liệu mạng lưới
                            thật theo hồ sơ.
                          </p>
                        </div>
                        <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
                          Dữ liệu Demo
                        </span>
                      </div>
                    </div>
                  </section>

                  {caseData.paymentReview && (
                    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                      <h2 className="text-lg font-bold">
                        Chi tiết Payment Consistency
                      </h2>
                      <div className="mt-4 space-y-2">
                        {caseData.paymentReview.results.map((item) => (
                          <div
                            key={item.field}
                            className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-50 p-3"
                          >
                            <div>
                              <p className="text-sm font-semibold">
                                {item.label}
                              </p>
                              <p className="mt-1 text-xs text-slate-500">
                                Dự kiến: {item.expectedValue || "Chưa nhập"} ·
                                Đã nhập: {item.enteredValue || "Chưa nhập"}
                              </p>
                            </div>
                            <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">
                              {item.status}
                            </span>
                          </div>
                        ))}
                      </div>
                      <p className="mt-3 text-xs text-slate-500">
                        Xác minh ngân hàng:{" "}
                        {caseData.paymentReview.bankVerification}
                      </p>
                    </section>
                  )}

                  <section className="rounded-2xl border border-amber-200 bg-amber-50 p-6">
                    <div className="flex items-start gap-3">
                      <ShieldAlert className="mt-0.5 shrink-0 text-amber-700" />
                      <div>
                        <h2 className="font-bold text-amber-900">
                          Chưa thể đưa ra kết luận rủi ro
                        </h2>
                        <p className="mt-2 text-sm leading-6 text-amber-800">
                          Đây là hồ sơ Demo. Hệ thống không tự gán HIGH,
                          MEDIUM hoặc LOW khi chưa có phân tích thực tế.
                        </p>
                        <h3 className="mt-4 font-semibold text-amber-900">
                          Khuyến nghị an toàn
                        </h3>
                        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-amber-800">
                          <li>
                            Không chuyển tiền khi thông tin người nhận chưa
                            được xác minh độc lập.
                          </li>
                          <li>
                            Không cung cấp mã OTP, mật khẩu hoặc thông tin
                            đăng nhập.
                          </li>
                          <li>
                            Đối chiếu thông tin người nhận qua kênh chính thức
                            của ngân hàng hoặc đơn vị cung cấp dịch vụ.
                          </li>
                        </ul>
                      </div>
                    </div>
                  </section>
                </>
              )}

              {/* NAVIGATION */}
              <div className="flex flex-wrap gap-3">
                <Link
                  href="/context"
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Xem Context
                </Link>

                <Link
                  href="/payment"
                  className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700"
                >
                  Mở Payment Consistency
                  <ArrowRight size={16} />
                </Link>
              </div>
            </div>
          )}
        </div>
      </main>
    </>
  );
}
