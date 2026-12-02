
"use client";

import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
} from "react";
import { useRouter } from "next/navigation";
import {
  UploadCloud,
  Images,
  ImagePlus,
  X,
  Trash2,
  ShieldCheck,
  LoaderCircle,
  AlertCircle,
  CheckCircle2,
  FileImage,
} from "lucide-react";

import { saveDemoUploadCase } from "@/services/uploadStorage";
import { uploadImages } from "@/services/api";

import type {
  StoredUploadCase,
  StoredUploadFile,
} from "@/types/scamguard";

const MAX_FILES = 5;
const MAX_FILE_SIZE = 10 * 1024 * 1024;
const MAX_TOTAL_SIZE = 30 * 1024 * 1024;

const ALLOWED_TYPES = [
  "image/png",
  "image/jpeg",
  "image/webp",
];

interface UploadedImage {
  id: string;
  file: File;
  previewUrl: string;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }

  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function createId(): string {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function isAllowedImage(file: File): boolean {
  if (file.type) {
    return ALLOWED_TYPES.includes(file.type);
  }

  return /\.(jpg|jpeg|png|webp)$/i.test(file.name);
}

export default function UploadPanel() {
  const router = useRouter();

  const [images, setImages] = useState<UploadedImage[]>([]);
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const [savedCaseId, setSavedCaseId] = useState("");

  const inputRef = useRef<HTMLInputElement>(null);
  const imagesRef = useRef<UploadedImage[]>([]);

  const totalSize = images.reduce(
    (sum, item) => sum + item.file.size,
    0
  );

  useEffect(() => {
    imagesRef.current = images;
  }, [images]);

  useEffect(() => {
    return () => {
      imagesRef.current.forEach((item) => {
        URL.revokeObjectURL(item.previewUrl);
      });
    };
  }, []);

  function resetSavedState() {
    setSavedCaseId("");
  }

  function handleFiles(fileList: FileList | File[]) {
    const next = [...images];
    const messages: string[] = [];

    Array.from(fileList).forEach((file) => {
      if (!isAllowedImage(file)) {
        messages.push(
          `${file.name}: Chỉ hỗ trợ JPG, JPEG, PNG hoặc WEBP.`
        );
        return;
      }

      if (file.size > MAX_FILE_SIZE) {
        messages.push(
          `${file.name}: Dung lượng vượt quá 10 MB.`
        );
        return;
      }

      if (
        next.some(
          (x) =>
            x.file.name === file.name &&
            x.file.size === file.size &&
            x.file.lastModified === file.lastModified
        )
      ) {
        messages.push(`${file.name}: Ảnh đã được chọn.`);
        return;
      }

      if (next.length >= MAX_FILES) {
        messages.push("Chỉ được chọn tối đa 5 ảnh.");
        return;
      }

      const used = next.reduce(
        (sum, x) => sum + x.file.size,
        0
      );

      if (used + file.size > MAX_TOTAL_SIZE) {
        messages.push(
          `${file.name}: Tổng dung lượng sẽ vượt quá 30 MB.`
        );
        return;
      }

      next.push({
        id: createId(),
        file,
        previewUrl: URL.createObjectURL(file),
      });
    });

    setImages(next);
    setError(messages.join("\n"));
    resetSavedState();
  }

  function handleFileChange(
    event: ChangeEvent<HTMLInputElement>
  ) {
    if (event.target.files) {
      handleFiles(event.target.files);
    }

    event.target.value = "";
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsDragging(false);

    if (!loading) {
      handleFiles(event.dataTransfer.files);
    }
  }

  function removeImage(id: string) {
    const target = images.find((item) => item.id === id);

    if (target) {
      URL.revokeObjectURL(target.previewUrl);
    }

    setImages((current) =>
      current.filter((item) => item.id !== id)
    );

    setError("");
    resetSavedState();
  }

  function clearAll() {
    images.forEach((item) => {
      URL.revokeObjectURL(item.previewUrl);
    });

    setImages([]);
    setError("");
    resetSavedState();

    if (inputRef.current) {
      inputRef.current.value = "";
    }
  }

  // ==========================================
  // UPLOAD TO BACKEND
  // ==========================================

  async function handleSaveCase() {
    if (images.length === 0) {
      setError(
        "Vui lòng tải lên ít nhất một ảnh JPG, PNG hoặc WEBP."
      );
      return;
    }

    if (loading) return;

    setLoading(true);
    setError("");
    setSavedCaseId("");

    try {
      // 1. Gửi ảnh và hội thoại đến Backend
      const response = await uploadImages(
        images.map((item) => item.file),
        text
      );

      if (!response.case_id) {
        throw new Error(
          "Backend không trả về Case ID hợp lệ."
        );
      }

      // 2. Nhận Case ID thật từ Backend
      const caseId = response.case_id;

      // 3. Chuẩn bị dữ liệu ảnh để lưu IndexedDB
      const files: StoredUploadFile[] = images.map(
        (item) => ({
          id: item.id,
          name: item.file.name,
          size: item.file.size,
          type: item.file.type,
          lastModified: item.file.lastModified,
          file: item.file,
        })
      );

      // 4. Tạo hồ sơ Real Mode
      const data: StoredUploadCase = {
        caseId,
        mode: "real",
        createdAt: new Date().toISOString(),
        conversationText: text,
        files,
      };

      // 5. Lưu hồ sơ trên trình duyệt
      await saveDemoUploadCase(data);

      // 6. Lưu thông tin Case đang hoạt động
      sessionStorage.setItem(
        "scamguard_active_case_id",
        caseId
      );

      sessionStorage.setItem(
        "scamguard_upload_mode",
        "real"
      );

      // 7. Hiển thị thành công
      setSavedCaseId(caseId);

    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Không thể gửi dữ liệu đến Backend."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="mx-auto max-w-4xl rounded-2xl border border-slate-200 bg-white p-6 shadow-sm md:p-8">

      {/* HEADER */}
      <div className="mb-7 flex items-center gap-3">
        <div className="rounded-xl bg-blue-100 p-3 text-blue-700">
          <ShieldCheck size={26} />
        </div>

        <div>
          <h2 className="text-2xl font-bold text-slate-900">
            Tải lên bằng chứng
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Cung cấp hình ảnh và nội dung liên quan đến giao dịch.
          </p>
        </div>
      </div>

      {/* BACKEND MODE NOTICE */}
      <div className="mb-6 flex gap-3 rounded-xl border border-blue-100 bg-blue-50 p-4 text-blue-800">
        <ShieldCheck
          className="mt-0.5 shrink-0"
          size={21}
        />

        <div>
          <p className="font-semibold">
            Backend Mode đang bật
          </p>

          <p className="mt-1 text-sm text-blue-700">
            Ảnh và hội thoại sẽ được gửi đến Backend
            để xử lý OCR và phân tích AI.
          </p>
        </div>
      </div>

      {/* IMAGE UPLOAD */}
      <div className="mb-3 flex items-center justify-between">
        <label className="font-semibold text-slate-800">
          Hình ảnh bằng chứng
        </label>

        <span className="text-sm text-slate-500">
          {images.length}/{MAX_FILES} ảnh
        </span>
      </div>

      <div
        onDragOver={(event) => {
          event.preventDefault();

          if (!loading) {
            setIsDragging(true);
          }
        }}
        onDragLeave={(event) => {
          event.preventDefault();
          setIsDragging(false);
        }}
        onDrop={handleDrop}
        className={`rounded-2xl border-2 border-dashed p-7 text-center transition md:p-10 ${
          isDragging
            ? "border-blue-600 bg-blue-100"
            : "border-blue-300 bg-blue-50 hover:bg-blue-100"
        } ${
          loading
            ? "pointer-events-none opacity-60"
            : ""
        }`}
      >
        <div className="mx-auto mb-4 w-fit rounded-2xl bg-white p-4 text-blue-600 shadow-sm">
          <Images size={38} />
        </div>

        <p className="font-semibold text-slate-800">
          {isDragging
            ? "Thả hình ảnh vào đây"
            : "Kéo và thả hình ảnh vào đây"}
        </p>

        <p className="mt-2 text-sm text-slate-500">
          Hoặc chọn nhiều ảnh từ thiết bị của bạn
        </p>

        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={loading || images.length >= MAX_FILES}
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-300"
        >
          <ImagePlus size={18} />
          Chọn hình ảnh
        </button>

        <input
          ref={inputRef}
          type="file"
          multiple
          accept="image/png,image/jpeg,image/webp,.jpg,.jpeg,.png,.webp"
          className="hidden"
          onChange={handleFileChange}
          disabled={loading}
        />

        <p className="mt-5 text-xs text-slate-500">
          JPG · JPEG · PNG · WEBP
        </p>

        <p className="mt-1 text-xs text-slate-500">
          Tối đa 5 ảnh · 10 MB mỗi ảnh · Tổng tối đa 30 MB
        </p>
      </div>

      {/* SELECTED IMAGES */}
      {images.length > 0 && (
        <div className="mt-8">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-semibold text-slate-800">
                Ảnh đã chọn ({images.length}/{MAX_FILES})
              </h3>

              <p className="mt-1 text-xs text-slate-500">
                Tổng dung lượng: {formatFileSize(totalSize)}
              </p>
            </div>

            <button
              type="button"
              onClick={clearAll}
              disabled={loading}
              className="inline-flex items-center gap-2 text-sm font-semibold text-red-600 hover:text-red-700 disabled:opacity-50"
            >
              <Trash2 size={16} />
              Xóa tất cả
            </button>
          </div>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
            {images.map((item, index) => (
              <div
                key={item.id}
                className="overflow-hidden rounded-xl border border-slate-200 bg-white"
              >
                <div className="relative aspect-square bg-slate-100">
                  <img
                    src={item.previewUrl}
                    alt={`Ảnh bằng chứng ${index + 1}`}
                    className="h-full w-full object-cover"
                  />

                  <span className="absolute left-2 top-2 rounded-md bg-black/60 px-2 py-1 text-xs font-semibold text-white">
                    Ảnh {index + 1}
                  </span>

                  <button
                    type="button"
                    onClick={() => removeImage(item.id)}
                    disabled={loading}
                    aria-label={`Xóa ${item.file.name}`}
                    className="absolute right-2 top-2 rounded-full bg-white p-2 text-red-600 shadow hover:bg-red-50 disabled:opacity-50"
                  >
                    <X size={15} />
                  </button>
                </div>

                <div className="p-3">
                  <p
                    className="truncate text-xs font-semibold text-slate-700"
                    title={item.file.name}
                  >
                    {item.file.name}
                  </p>

                  <p className="mt-1 text-xs text-slate-400">
                    {formatFileSize(item.file.size)}
                  </p>
                </div>
              </div>
            ))}
          </div>

          {images.length < MAX_FILES && (
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              disabled={loading}
              className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-blue-600 hover:text-blue-700"
            >
              <ImagePlus size={17} />
              Thêm ảnh khác
            </button>
          )}
        </div>
      )}

      {/* CONVERSATION TEXT */}
      <div className="mt-9">
        <div className="mb-3 flex items-center gap-2 text-slate-800">
          <FileImage
            size={19}
            className="text-slate-500"
          />

          <label
            htmlFor="conversation-text"
            className="font-semibold"
          >
            Nội dung hội thoại bổ sung
          </label>
        </div>

        <textarea
          id="conversation-text"
          value={text}
          onChange={(event) => {
            setText(event.target.value);
            setSavedCaseId("");
          }}
          disabled={loading}
          placeholder="Dán nội dung tin nhắn hoặc thông tin liên quan đến giao dịch tại đây..."
          className="min-h-48 w-full rounded-xl border border-slate-200 p-4 text-sm text-slate-800 outline-none placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-slate-100"
        />

        <p className="mt-2 text-xs text-slate-400">
          Có thể tải ảnh và nhập hội thoại bổ sung.
        </p>
      </div>

      {/* PRIVACY NOTICE */}
      <div className="mt-6 flex items-start gap-3 rounded-xl bg-slate-50 p-4 text-sm leading-relaxed text-slate-600">
        <ShieldCheck
          size={22}
          className="shrink-0 text-blue-600"
        />

        <p>
          Không tải lên mật khẩu, mã OTP hoặc thông tin cá nhân
          không cần thiết. Dữ liệu sẽ được gửi đến Backend
          để xử lý phân tích.
        </p>
      </div>

      {/* ERROR */}
      {error && (
        <div
          role="alert"
          className="mt-6 flex gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-red-700"
        >
          <AlertCircle
            size={21}
            className="mt-0.5 shrink-0"
          />

          <p className="whitespace-pre-line text-sm">
            {error}
          </p>
        </div>
      )}

      {/* SUCCESS */}
      {savedCaseId && (
        <div className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-800">
          <div className="flex items-start gap-3">
            <CheckCircle2
              size={22}
              className="mt-0.5 shrink-0"
            />

            <div>
              <p className="font-semibold">
                Đã gửi dữ liệu thành công
              </p>

              <p className="mt-2 break-all text-xs font-semibold">
                Case ID: {savedCaseId}
              </p>

              <p className="mt-2 text-sm">
                Backend đã tiếp nhận hồ sơ gồm {images.length} ảnh
                và nội dung hội thoại.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => router.push("/context")}
            className="mt-4 w-full rounded-xl bg-emerald-600 px-5 py-3 font-semibold text-white hover:bg-emerald-700"
          >
            Tiếp tục đến Scam Context AI
          </button>
        </div>
      )}

      {/* SUBMIT */}
      <button
        type="button"
        onClick={handleSaveCase}
        disabled={loading || images.length === 0}
        className="mt-8 flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-4 font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-300"
      >
        {loading ? (
          <>
            <LoaderCircle
              size={20}
              className="animate-spin"
            />
            Đang gửi dữ liệu đến Backend...
          </>
        ) : (
          <>
            <UploadCloud size={20} />
            Tiếp nhận và phân tích dữ liệu
          </>
        )}
      </button>
    </section>
  );
}
