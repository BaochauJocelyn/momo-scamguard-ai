"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowRight, AlertCircle, Wallet, Save, ShieldAlert } from "lucide-react";
import AppNavigation from "@/components/layout/AppNavigation";
import { getDemoUploadCase, updateDemoUploadCase } from "@/services/uploadStorage";
import type { FieldMatchStatus, PaymentFieldResult, StoredUploadCase, StoredPaymentReview } from "@/types/scamguard";
import { analyzePayment } from "@/services/api";

interface FormValues {
  expectedRecipient: string;
  expectedAccount: string;
  expectedAmount: string;
  enteredRecipient: string;
  enteredAccount: string;
  enteredAmount: string;
}

const EMPTY_FORM: FormValues = {
  expectedRecipient: "", expectedAccount: "", expectedAmount: "",
  enteredRecipient: "", enteredAccount: "", enteredAmount: "",
};

function normalizeText(value: string): string { return value.trim().toLocaleLowerCase("vi-VN").replace(/\s+/g, " "); }
function normalizeAmount(value: string): string { return value.replace(/[^0-9]/g, ""); }
function compare(label: string, field: PaymentFieldResult["field"], expected: string, entered: string): PaymentFieldResult {
  let status: FieldMatchStatus = "INSUFFICIENT_DATA";
  if (expected.trim() && entered.trim()) {
    const same = field === "amount"
      ? normalizeAmount(expected) === normalizeAmount(entered)
      : normalizeText(expected) === normalizeText(entered);
    status = same ? "MATCH" : "MISMATCH";
  }
  return { field, label, expectedValue: expected, enteredValue: entered, status };
}

function StatusPill({ status }: { status: FieldMatchStatus }) {
  const styles = status === "MATCH" ? "bg-emerald-100 text-emerald-800" : status === "MISMATCH" ? "bg-red-100 text-red-800" : "bg-amber-100 text-amber-800";
  const label = status === "MATCH" ? "Khớp" : status === "MISMATCH" ? "Không khớp" : "Chưa đủ dữ liệu";
  return <span className={`rounded-full px-3 py-1 text-xs font-semibold ${styles}`}>{label}</span>;
}

export default function PaymentPage() {
  const [caseData, setCaseData] = useState<StoredUploadCase | null>(null);
  const [caseError, setCaseError] = useState("");
  const [form, setForm] = useState<FormValues>(EMPTY_FORM);
  const [results, setResults] = useState<PaymentFieldResult[] | null>(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const caseId = sessionStorage.getItem("scamguard_active_case_id");
        if (!caseId) { setCaseError("Chưa có hồ sơ. Hãy tải bằng chứng trước."); return; }
        const data = await getDemoUploadCase(caseId);
        if (!data) { setCaseError("Không tìm thấy hồ sơ trong trình duyệt này."); return; }
        if (!cancelled) {
          setCaseData(data);
          if (data.paymentReview) {
            const review = data.paymentReview;
            setForm({
              expectedRecipient: review.expectedRecipient,
              expectedAccount: review.expectedAccount,
              expectedAmount: review.expectedAmount,
              enteredRecipient: review.enteredRecipient,
              enteredAccount: review.enteredAccount,
              enteredAmount: review.enteredAmount,
            });
            setResults(review.results);
          }
        }
      } catch (err) { setCaseError(err instanceof Error ? err.message : "Không thể đọc hồ sơ."); }
    }
    void load();
    return () => { cancelled = true; };
  }, []);

  const hasAnyInput = useMemo(() => [form.expectedRecipient, form.expectedAccount, form.expectedAmount, form.enteredRecipient, form.enteredAccount, form.enteredAmount].some((value) => value.trim().length > 0), [form]);

  function setField(key: keyof FormValues, value: string) {
    setForm((current) => ({ ...current, [key]: value }));
    setMessage("");
  }

  async function handleCompare(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!caseData) return;
    if (!hasAnyInput) { setMessage("Hãy nhập ít nhất một cặp thông tin để đối chiếu."); return; }

    setSaving(true);
    setMessage("");
    try {
      const backendResult = await analyzePayment(caseData.caseId, {
        expected_recipient_name: form.expectedRecipient || undefined,
        expected_account: form.expectedAccount || undefined,
        expected_amount: form.expectedAmount || undefined,
        entered_recipient_name: form.enteredRecipient || undefined,
        entered_account: form.enteredAccount || undefined,
        entered_amount: form.enteredAmount || undefined,
      });

      const backendFields = backendResult.manual_comparison?.fields ?? [];
      if (backendFields.length !== 3) {
        throw new Error("Backend chưa trả về đủ ba trường đối chiếu. Hãy thử lại.");
      }
      const nextResults: PaymentFieldResult[] = backendFields.map((field) => ({
        field: field.field as PaymentFieldResult["field"],
        label: field.label,
        expectedValue: field.expected_value,
        enteredValue: field.entered_value,
        status: field.status as FieldMatchStatus,
      }));

      const review: StoredPaymentReview = {
        ...form,
        results: nextResults,
        bankVerification: "UNVERIFIED",
        reviewedAt: new Date().toISOString(),
      };
      const updated = await updateDemoUploadCase(caseData.caseId, (current) => ({ ...current, paymentReview: review }));
      setCaseData(updated);
      setResults(nextResults);
      setMessage(`Đã đối chiếu trên Backend và lưu vào hồ sơ. Mức rủi ro Payment: ${backendResult.risk_level}.`);
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Không thể gửi dữ liệu đến Backend.");
    } finally { setSaving(false); }
  }

  return (
    <>
      <AppNavigation />
      <main className="min-h-screen bg-slate-50 px-4 py-8 md:px-6">
        <div className="mx-auto max-w-6xl">
          <div className="mb-7 flex items-center gap-3"><div className="rounded-xl bg-blue-100 p-3 text-blue-700"><Wallet size={25} /></div><div><p className="text-sm font-semibold text-blue-600">SCAMGUARD AI</p><h1 className="text-3xl font-bold text-slate-900">Payment Consistency</h1></div></div>
          <p className="mb-6 max-w-3xl text-sm leading-6 text-slate-600">Gửi thông tin dự kiến và thông tin trên màn hình thanh toán đến Backend để đối chiếu. Hệ thống không kết nối ngân hàng và không tự xác minh danh tính người nhận.</p>

          {caseError && <div className="mb-6 flex gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-amber-900"><AlertCircle className="shrink-0" /><div><p className="font-semibold">Chưa có hồ sơ hoạt động</p><p className="mt-1 text-sm">{caseError}</p><Link href="/upload" className="mt-2 inline-block text-sm font-semibold underline">Đến trang Upload</Link></div></div>}

          {caseData && <>
            <div className="mb-6 rounded-xl border border-slate-200 bg-white p-4"><p className="text-xs text-slate-500">CASE ID ĐANG XỬ LÝ</p><p className="mt-1 break-all font-bold">{caseData.caseId}</p></div>
            <div className="mb-6 flex gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-amber-900"><ShieldAlert className="mt-0.5 shrink-0" /><p className="text-sm leading-6"><strong>Lưu ý:</strong> Backend đối chiếu các giá trị bạn cung cấp và lưu kết quả vào Case. Trạng thái ngân hàng luôn là UNVERIFIED vì hệ thống chưa kết nối kênh xác minh độc lập.</p></div>

            <form onSubmit={handleCompare} className="grid gap-6 lg:grid-cols-2">
              <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"><h2 className="text-lg font-bold">Thông tin dự kiến</h2><p className="mt-1 text-sm text-slate-500">Thông tin nhận từ người bán hoặc nội dung giao dịch.</p>
                <div className="mt-5 space-y-4">
                  <label className="block text-sm font-medium">Tên người nhận<input value={form.expectedRecipient} onChange={(e) => setField("expectedRecipient", e.target.value)} className="mt-2 w-full rounded-xl border border-slate-300 px-3 py-3 outline-none focus:border-blue-500" placeholder="Nhập tên người nhận dự kiến" /></label>
                  <label className="block text-sm font-medium">Số tài khoản<input value={form.expectedAccount} onChange={(e) => setField("expectedAccount", e.target.value)} className="mt-2 w-full rounded-xl border border-slate-300 px-3 py-3 outline-none focus:border-blue-500" placeholder="Nhập số tài khoản dự kiến" /></label>
                  <label className="block text-sm font-medium">Số tiền<input inputMode="numeric" value={form.expectedAmount} onChange={(e) => setField("expectedAmount", e.target.value)} className="mt-2 w-full rounded-xl border border-slate-300 px-3 py-3 outline-none focus:border-blue-500" placeholder="Ví dụ: 2000000" /></label>
                </div>
              </section>
              <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"><h2 className="text-lg font-bold">Thông tin thanh toán cần kiểm tra</h2><p className="mt-1 text-sm text-slate-500">Nhập thông tin đọc được từ màn hình hoặc QR.</p>
                <div className="mt-5 space-y-4">
                  <label className="block text-sm font-medium">Tên người nhận<input value={form.enteredRecipient} onChange={(e) => setField("enteredRecipient", e.target.value)} className="mt-2 w-full rounded-xl border border-slate-300 px-3 py-3 outline-none focus:border-blue-500" placeholder="Nhập tên hiển thị trên giao dịch" /></label>
                  <label className="block text-sm font-medium">Số tài khoản<input value={form.enteredAccount} onChange={(e) => setField("enteredAccount", e.target.value)} className="mt-2 w-full rounded-xl border border-slate-300 px-3 py-3 outline-none focus:border-blue-500" placeholder="Nhập số tài khoản trên giao dịch" /></label>
                  <label className="block text-sm font-medium">Số tiền<input inputMode="numeric" value={form.enteredAmount} onChange={(e) => setField("enteredAmount", e.target.value)} className="mt-2 w-full rounded-xl border border-slate-300 px-3 py-3 outline-none focus:border-blue-500" placeholder="Ví dụ: 2000000" /></label>
                </div>
              </section>
              <div className="lg:col-span-2"><button disabled={saving} type="submit" className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-4 font-semibold text-white hover:bg-blue-700 disabled:opacity-60"><Save size={18} />{saving ? "Đang lưu..." : "Đối chiếu và lưu vào hồ sơ"}</button>{message && <p role="status" className="mt-3 text-sm text-slate-700">{message}</p>}</div>
            </form>
          </>}

          {results && <section className="mt-7 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"><div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-lg font-bold">Kết quả đối chiếu</h2><span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">Ngân hàng: UNVERIFIED</span></div><div className="mt-4 overflow-x-auto"><table className="w-full min-w-[620px] text-left text-sm"><thead className="bg-slate-50 text-slate-600"><tr><th className="p-3">Trường</th><th className="p-3">Dự kiến</th><th className="p-3">Đã nhập</th><th className="p-3">Kết quả</th></tr></thead><tbody>{results.map((result) => <tr key={result.field} className="border-t border-slate-100"><td className="p-3 font-semibold">{result.label}</td><td className="p-3">{result.expectedValue || "—"}</td><td className="p-3">{result.enteredValue || "—"}</td><td className="p-3"><StatusPill status={result.status} /></td></tr>)}</tbody></table></div><p className="mt-4 text-xs leading-5 text-slate-500">Kết quả chỉ phản ánh phép so sánh dữ liệu nhập. Không phải xác nhận danh tính người nhận, tài khoản ngân hàng hoặc giao dịch.</p></section>}

          <div className="mt-7 flex flex-wrap gap-3"><Link href="/network" className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700">Tiếp tục Scam Network <ArrowRight size={16} /></Link><Link href="/report" className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-700">Xem báo cáo</Link></div>
        </div>
      </main>
    </>
  );
}
