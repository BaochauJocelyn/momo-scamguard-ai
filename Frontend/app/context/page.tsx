
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  FileImage,
  MessageSquareText,
  ShieldCheck,
  Wallet,
  Network,
  FileChartColumnIncreasing,
  RefreshCw,
} from "lucide-react";

import AppNavigation from "@/components/layout/AppNavigation";
import { getDemoUploadCase } from "@/services/uploadStorage";
import { analyzeContext, getReport, type ReportResponse } from "@/services/api";
import type { StoredUploadCase } from "@/types/scamguard";

interface PreviewFile {
  id: string;
  name: string;
  size: number;
  url: string;
}

function formatDate(value: string): string {
  return new Date(value).toLocaleString("vi-VN");
}

function riskLabel(level?: string): string {
  switch (level?.toUpperCase()) {
    case "HIGH":
      return "Rủi ro cao";
    case "MEDIUM":
      return "Rủi ro trung bình";
    case "LOW":
      return "Rủi ro thấp";
    case "INSUFFICIENT":
      return "Chưa đủ dữ liệu";
    default:
      return "Chưa xác định";
  }
}

function riskStyle(level?: string): string {
  switch (level?.toUpperCase()) {
    case "HIGH":
      return "bg-red-100 text-red-700 border-red-200";
    case "MEDIUM":
      return "bg-amber-100 text-amber-700 border-amber-200";
    case "LOW":
      return "bg-green-100 text-green-700 border-green-200";
    default:
      return "bg-slate-100 text-slate-600 border-slate-200";
  }
}

function SectionTitle({
  icon: Icon,
  title,
}: {
  icon: React.ElementType;
  title: string;
}) {
  return (
    <div className="mb-4 flex items-center gap-2">
      <Icon className="text-blue-600" size={21} />
      <h2 className="text-lg font-bold text-slate-900">{title}</h2>
    </div>
  );
}

function DataList({
  title,
  items,
}: {
  title: string;
  items: string[];
}) {
  return (
    <div className="rounded-xl bg-slate-50 p-4">
      <p className="text-sm font-semibold text-slate-700">{title}</p>
      {items.length > 0 ? (
        <ul className="mt-2 space-y-2">
          {items.map((item, index) => (
            <li
              key={`${title}-${index}`}
              className="break-all text-sm text-slate-600"
            >
              • {item}
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-sm text-slate-400">Không phát hiện</p>
      )}
    </div>
  );
}

export default function ContextPage() {
  const [uploadCase, setUploadCase] =
    useState<StoredUploadCase | null>(null);

  const [report, setReport] = useState<ReportResponse | null>(null);
  const [previews, setPreviews] = useState<PreviewFile[]>([]);
  const [loading, setLoading] = useState(true);
  const [reportLoading, setReportLoading] = useState(false);
  const [error, setError] = useState("");
  const [reportError, setReportError] = useState("");

  useEffect(() => {
    let cancelled = false;
    let urls: string[] = [];

    async function loadCase() {
      try {
        const caseId = sessionStorage.getItem(
          "scamguard_active_case_id"
        );

        if (!caseId) {
          setError(
            "Chưa có hồ sơ đang hoạt động. Hãy tải bằng chứng trước."
          );
          return;
        }

        const result = await getDemoUploadCase(caseId);

        if (!result) {
          setError(
            "Không tìm thấy hồ sơ trong IndexedDB của trình duyệt này."
          );
          return;
        }

        if (cancelled) return;

        setUploadCase(result);

        const previewItems = result.files.map((item) => {
          const url = URL.createObjectURL(item.file);
          urls.push(url);

          return {
            id: item.id,
            name: item.name,
            size: item.size,
            url,
          };
        });

        setPreviews(previewItems);

        // Chỉ gọi Backend với hồ sơ Real Mode.
        if (result.mode === "real") {
          setReportLoading(true);
          setReportError("");

          try {
            await analyzeContext(result.caseId);
            const reportData = await getReport(result.caseId);

            if (!cancelled) {
              setReport(reportData);
            }
          } catch (err) {
            if (!cancelled) {
              setReportError(
                err instanceof Error
                  ? err.message
                  : "Không thể tải báo cáo từ Backend."
              );
            }
          } finally {
            if (!cancelled) {
              setReportLoading(false);
            }
          }
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Không thể đọc hồ sơ."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadCase();

    return () => {
      cancelled = true;
      urls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, []);

  const context = report?.context_analysis;
  const payment = report?.payment_analysis;
  const network = report?.network_analysis;
  const assessment = report?.final_assessment;

  return (
    <>
      <AppNavigation />

      <main className="min-h-screen bg-slate-50 px-4 py-8 md:px-6">
        <div className="mx-auto max-w-7xl">
          <Link
            href="/upload"
            className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-blue-600 hover:text-blue-800"
          >
            <ArrowLeft size={17} />
            Quay lại tải bằng chứng
          </Link>

          <div className="mb-7 flex items-center gap-3">
            <div className="rounded-xl bg-blue-100 p-3 text-blue-700">
              <MessageSquareText size={25} />
            </div>

            <div>
              <p className="text-sm font-semibold text-blue-600">
                SCAMGUARD AI
              </p>
              <h1 className="text-3xl font-bold text-slate-900">
                Scam Context AI
              </h1>
            </div>
          </div>

          {loading && (
            <div className="rounded-xl border bg-white p-6 text-slate-600">
              Đang tải hồ sơ...
            </div>
          )}

          {error && !loading && (
            <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-5 text-amber-900">
              <AlertCircle className="shrink-0" />

              <div>
                <p className="font-semibold">
                  Chưa có dữ liệu hồ sơ
                </p>

                <p className="mt-1 text-sm">{error}</p>

                <Link
                  href="/upload"
                  className="mt-3 inline-flex items-center gap-2 text-sm font-semibold underline"
                >
                  Đến trang Upload
                  <ArrowRight size={15} />
                </Link>
              </div>
            </div>
          )}

          {uploadCase && (
            <div className="space-y-6">
              {/* CASE INFORMATION */}
              <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Hồ sơ đang kiểm tra
                    </p>

                    <h2 className="mt-2 break-all text-xl font-bold text-slate-900">
                      {uploadCase.caseId}
                    </h2>

                    <p className="mt-2 text-sm text-slate-500">
                      Tạo lúc {formatDate(uploadCase.createdAt)}
                    </p>
                  </div>

                  <span
                    className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
                      uploadCase.mode === "real"
                        ? "bg-green-100 text-green-700"
                        : "bg-blue-50 text-blue-700"
                    }`}
                  >
                    {uploadCase.mode === "real"
                      ? "REAL / BACKEND MODE"
                      : "DEMO MODE"}
                  </span>
                </div>

                <div className="mt-5 grid gap-3 sm:grid-cols-3">
                  <div className="rounded-xl bg-slate-50 p-4">
                    <p className="text-xs text-slate-500">Số ảnh</p>
                    <p className="mt-1 text-2xl font-bold">
                      {uploadCase.files.length}
                    </p>
                  </div>

                  <div className="rounded-xl bg-slate-50 p-4">
                    <p className="text-xs text-slate-500">
                      Hội thoại bổ sung
                    </p>
                    <p className="mt-1 text-2xl font-bold">
                      {uploadCase.conversationText.trim()
                        ? "Có"
                        : "Không"}
                    </p>
                  </div>

                  <div className="rounded-xl bg-slate-50 p-4">
                    <p className="text-xs text-slate-500">
                      Trạng thái AI
                    </p>

                    <p className="mt-1 text-sm font-bold">
                      {uploadCase.mode === "demo"
                        ? "Chưa phân tích"
                        : reportLoading
                          ? "Đang phân tích..."
                          : report
                            ? "Đã nhận báo cáo"
                            : "Chưa có báo cáo"}
                    </p>
                  </div>
                </div>
              </section>

              {/* UPLOADED IMAGES */}
              <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="mb-4 flex items-center gap-2">
                  <FileImage className="text-blue-600" />
                  <h2 className="text-lg font-bold">
                    Bằng chứng đã tải lên
                  </h2>
                </div>

                {previews.length ? (
                  <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-5">
                    {previews.map((item) => (
                      <div
                        key={item.id}
                        className="overflow-hidden rounded-xl border border-slate-200"
                      >
                        <img
                          src={item.url}
                          alt={item.name}
                          className="aspect-square w-full bg-slate-100 object-cover"
                        />

                        <div className="p-3">
                          <p
                            className="truncate text-xs font-semibold"
                            title={item.name}
                          >
                            {item.name}
                          </p>

                          <p className="mt-1 text-xs text-slate-500">
                            {(item.size / (1024 * 1024)).toFixed(2)} MB
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-slate-500">
                    Hồ sơ không có ảnh đính kèm.
                  </p>
                )}
              </section>

              {/* CONVERSATION */}
              <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <h2 className="text-lg font-bold">
                  Nội dung hội thoại
                </h2>

                {uploadCase.conversationText.trim() ? (
                  <p className="mt-3 whitespace-pre-wrap rounded-xl bg-slate-50 p-4 text-sm leading-6 text-slate-700">
                    {uploadCase.conversationText}
                  </p>
                ) : (
                  <p className="mt-3 text-sm text-slate-500">
                    Chưa có nội dung hội thoại bổ sung.
                  </p>
                )}
              </section>

              {/* DEMO MODE */}
              {uploadCase.mode === "demo" && (
                <section className="rounded-2xl border border-amber-200 bg-amber-50 p-6">
                  <div className="flex items-start gap-3">
                    <ShieldCheck className="mt-0.5 shrink-0 text-amber-700" />

                    <div>
                      <h2 className="font-bold text-amber-900">
                        Trạng thái phân tích: Chưa thực hiện
                      </h2>

                      <p className="mt-1 text-sm leading-6 text-amber-800">
                        Hồ sơ đang ở Demo Mode. Các khu vực OCR,
                        Semantic Primitives và Entity Extraction
                        chưa được kết nối với Backend.
                      </p>
                    </div>
                  </div>

                  <div className="mt-5 grid gap-3 md:grid-cols-3">
                    {[
                      "OCR – Chưa xử lý",
                      "Semantic Primitives – Chưa phân tích",
                      "Entity Extraction – Chưa trích xuất",
                    ].map((label) => (
                      <div
                        key={label}
                        className="rounded-lg border border-amber-200 bg-white/70 p-3 text-sm font-medium text-amber-900"
                      >
                        {label}
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* REAL MODE: LOADING */}
              {uploadCase.mode === "real" && reportLoading && (
                <section className="rounded-2xl border border-blue-200 bg-blue-50 p-6">
                  <div className="flex items-center gap-3 text-blue-800">
                    <RefreshCw className="animate-spin" size={20} />
                    <div>
                      <p className="font-semibold">
                        Đang tải báo cáo phân tích
                      </p>
                      <p className="mt-1 text-sm">
                        Backend đang xử lý Context, Payment và Network.
                      </p>
                    </div>
                  </div>
                </section>
              )}

              {/* REAL MODE: ERROR */}
              {uploadCase.mode === "real" && reportError && (
                <section className="rounded-2xl border border-red-200 bg-red-50 p-6">
                  <div className="flex items-start gap-3 text-red-800">
                    <AlertCircle className="shrink-0" />

                    <div>
                      <h2 className="font-bold">
                        Không thể tải báo cáo từ Backend
                      </h2>

                      <p className="mt-2 break-words text-sm">
                        {reportError}
                      </p>

                      <p className="mt-2 text-sm">
                        Kiểm tra Backend có đang chạy và Case ID còn
                        tồn tại trong bộ nhớ hay không.
                      </p>
                    </div>
                  </div>
                </section>
              )}

              {/* REAL MODE: CONTEXT ANALYSIS */}
              {context && (
                <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                  <SectionTitle
                    icon={MessageSquareText}
                    title="1. Context Analysis"
                  />

                  <div className="mb-4 flex flex-wrap items-center gap-3">
                    <span
                      className={`rounded-full border px-3 py-1.5 text-sm font-semibold ${riskStyle(
                        context.risk_level
                      )}`}
                    >
                      {riskLabel(context.risk_level)}
                    </span>
                  </div>

                  <div className="rounded-xl bg-slate-50 p-4">
                    <p className="text-sm font-semibold text-slate-700">
                      Tóm tắt phân tích
                    </p>

                    <p className="mt-2 whitespace-pre-wrap text-sm leading-7 text-slate-600">
                      {context.summary || "Chưa có nội dung tóm tắt."}
                    </p>
                  </div>

                  <div className="mt-4">
                    <p className="mb-3 font-semibold text-slate-800">
                      Semantic Primitives
                    </p>

                    {context.primitives?.length ? (
                      <div className="grid gap-3 md:grid-cols-2">
                        {context.primitives.map((item, index) => (
                          <div
                            key={`${item.name}-${index}`}
                            className="rounded-xl border border-slate-200 p-4"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <p className="font-semibold text-slate-800">
                                {item.name}
                              </p>

                              <span
                                className={`rounded-full px-2 py-1 text-xs font-semibold ${riskStyle(
                                  item.severity
                                )}`}
                              >
                                {item.severity}
                              </span>
                            </div>

                            <p className="mt-2 text-sm leading-6 text-slate-600">
                              {item.description}
                            </p>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-slate-500">
                        Không có Semantic Primitive.
                      </p>
                    )}
                  </div>

                  <div className="mt-5">
                    <p className="mb-3 font-semibold text-slate-800">
                      Entity Extraction
                    </p>

                    <div className="grid gap-3 md:grid-cols-2">
                      <DataList
                        title="Số điện thoại"
                        items={context.entities?.phone_numbers ?? []}
                      />

                      <DataList
                        title="Tài khoản ngân hàng"
                        items={context.entities?.bank_accounts ?? []}
                      />

                      <DataList
                        title="Đường dẫn URL"
                        items={context.entities?.urls ?? []}
                      />

                      <DataList
                        title="Số tiền"
                        items={(context.entities?.amounts ?? []).map(
                          (item) => String(item)
                        )}
                      />
                    </div>
                  </div>

                  <div className="mt-5">
                    <p className="mb-3 font-semibold text-slate-800">
                      Bằng chứng phân tích
                    </p>

                    {context.evidence?.length ? (
                      <div className="space-y-3">
                        {context.evidence.map((item, index) => (
                          <div
                            key={`evidence-${index}`}
                            className="rounded-xl border border-slate-200 p-4"
                          >
                            <p className="text-sm font-semibold text-slate-800">
                              “{item.text}”
                            </p>

                            <p className="mt-2 text-sm leading-6 text-slate-600">
                              {item.reason}
                            </p>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-slate-500">
                        Không có bằng chứng được trả về.
                      </p>
                    )}
                  </div>

                  {context.extracted_text && (
                    <div className="mt-5">
                      <p className="mb-2 font-semibold text-slate-800">
                        Nội dung OCR / văn bản trích xuất
                      </p>

                      <p className="whitespace-pre-wrap rounded-xl bg-slate-50 p-4 text-sm leading-6 text-slate-700">
                        {context.extracted_text}
                      </p>
                    </div>
                  )}
                </section>
              )}

              {/* PAYMENT ANALYSIS */}
              {payment && (
                <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                  <SectionTitle
                    icon={Wallet}
                    title="2. Payment Analysis"
                  />

                  <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-4">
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
                        <p className="mt-2 break-words text-sm font-bold text-slate-800">
                          {value}
                        </p>
                      </div>
                    ))}
                  </div>

                  <div className="mt-5 grid gap-3 md:grid-cols-2">
                    <DataList
                      title="Số tiền phát hiện (VND)"
                      items={(payment.detected_amounts_vnd ?? []).map(
                        (value) =>
                          `${Number(value).toLocaleString("vi-VN")} VND`
                      )}
                    />

                    <DataList
                      title="Tài khoản phát hiện"
                      items={payment.detected_accounts ?? []}
                    />
                  </div>

                  <div className="mt-5">
                    <p className="mb-2 font-semibold text-slate-800">
                      Findings
                    </p>

                    {payment.findings?.length ? (
                      <ul className="space-y-2 text-sm text-slate-600">
                        {payment.findings.map((item, index) => (
                          <li key={index}>• {item}</li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-sm text-slate-500">
                        Chưa có phát hiện thanh toán.
                      </p>
                    )}
                  </div>
                </section>
              )}

              {/* NETWORK ANALYSIS */}
              {network && (
                <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                  <SectionTitle
                    icon={Network}
                    title="3. Network Analysis"
                  />

                  <p className="mb-4 text-sm text-slate-600">
                    Trạng thái thực thể:{" "}
                    <span className="font-semibold text-slate-800">
                      {network.entity_status}
                    </span>
                  </p>

                  <div>
                    <p className="mb-3 font-semibold text-slate-800">
                      Related Entities
                    </p>

                    {network.related_entities?.length ? (
                      <div className="grid gap-3 md:grid-cols-2">
                        {network.related_entities.map((item, index) => (
                          <div
                            key={`entity-${index}`}
                            className="rounded-xl border border-slate-200 p-4"
                          >
                            <p className="font-semibold text-slate-800">
                              {item.entity_type}
                            </p>

                            <p className="mt-1 break-all text-sm text-blue-700">
                              {item.value}
                            </p>

                            <p className="mt-2 text-xs text-slate-500">
                              Nguồn: {item.source}
                            </p>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-slate-500">
                        Chưa có thực thể liên quan.
                      </p>
                    )}
                  </div>

                  <div className="mt-5">
                    <p className="mb-3 font-semibold text-slate-800">
                      Relationships
                    </p>

                    {network.relationships?.length ? (
                      <div className="space-y-3">
                        {network.relationships.map((item, index) => (
                          <div
                            key={`relationship-${index}`}
                            className="rounded-xl bg-slate-50 p-4"
                          >
                            <p className="break-all text-sm font-semibold text-slate-800">
                              {item.source} → {item.target}
                            </p>

                            <p className="mt-1 text-xs text-blue-700">
                              {item.relationship_type}
                            </p>

                            <p className="mt-2 text-sm text-slate-600">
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
                  </div>

                  {network.findings?.length ? (
                    <div className="mt-5">
                      <p className="mb-2 font-semibold text-slate-800">
                        Network Findings
                      </p>

                      <ul className="space-y-2 text-sm text-slate-600">
                        {network.findings.map((item, index) => (
                          <li key={index}>• {item}</li>
                        ))}
                      </ul>
                    </div>
                  ) : null}

                  <p className="mt-5 rounded-lg bg-amber-50 p-3 text-xs leading-5 text-amber-800">
                    Lưu ý: Các thực thể xuất hiện cùng một nội dung
                    không đồng nghĩa với việc chúng có quan hệ thực
                    tế đã được xác minh.
                  </p>
                </section>
              )}

              {/* FINAL ASSESSMENT */}
              {assessment && (
                <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                  <SectionTitle
                    icon={FileChartColumnIncreasing}
                    title="4. Final Assessment"
                  />

                  <div className="rounded-xl bg-slate-900 p-5 text-white">
                    <p className="text-sm text-slate-300">
                      Đánh giá rủi ro tổng hợp
                    </p>

                    <p className="mt-2 text-2xl font-bold">
                      {riskLabel(assessment.risk_level)}
                    </p>

                    <p className="mt-3 text-sm leading-6 text-slate-300">
                      {assessment.summary}
                    </p>
                  </div>

                  <div className="mt-5">
                    <p className="mb-3 font-semibold text-slate-800">
                      Risk Reasons
                    </p>

                    {assessment.reasons?.length ? (
                      <ul className="space-y-2 text-sm leading-6 text-slate-600">
                        {assessment.reasons.map((item, index) => (
                          <li key={index}>• {item}</li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-sm text-slate-500">
                        Chưa có lý do đánh giá.
                      </p>
                    )}
                  </div>

                  <div className="mt-5">
                    <p className="mb-3 font-semibold text-slate-800">
                      Recommendations
                    </p>

                    {assessment.recommendations?.length ? (
                      <ul className="space-y-2 text-sm leading-6 text-slate-600">
                        {assessment.recommendations.map((item, index) => (
                          <li key={index}>• {item}</li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-sm text-slate-500">
                        Chưa có khuyến nghị.
                      </p>
                    )}
                  </div>

                  {assessment.components && (
                    <div className="mt-5">
                      <p className="mb-3 font-semibold text-slate-800">
                        Risk Components
                      </p>

                      <div className="grid gap-3 sm:grid-cols-3">
                        {Object.entries(assessment.components).map(
                          ([key, value]) => (
                            <div
                              key={key}
                              className="rounded-xl bg-slate-50 p-4"
                            >
                              <p className="text-xs capitalize text-slate-500">
                                {key}
                              </p>

                              <p className="mt-2 text-sm font-bold text-slate-800">
                                {value
                                  ? riskLabel(String(value))
                                  : "Chưa đủ dữ liệu"}
                              </p>
                            </div>
                          )
                        )}
                      </div>
                    </div>
                  )}
                </section>
              )}

              {/* NAVIGATION */}
              <div className="flex flex-wrap gap-3">
                <Link
                  href="/payment"
                  className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700"
                >
                  Tiếp tục Payment Consistency
                  <ArrowRight size={16} />
                </Link>

                <Link
                  href="/report"
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Xem báo cáo hiện tại
                </Link>
              </div>
            </div>
          )}
        </div>
      </main>
    </>
  );
}
