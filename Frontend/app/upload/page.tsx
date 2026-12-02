import UploadPanel from "@/components/UploadPanel";
import AppNavigation from "@/components/layout/AppNavigation";

export default function UploadPage() {
  return (
    <>
      <AppNavigation />
      <main className="min-h-screen bg-slate-50 px-4 py-10 md:px-6 md:py-12">
        <div className="mx-auto max-w-6xl">
          <div className="mb-9">
            <p className="font-semibold text-blue-600">SCAMGUARD AI</p>
            <h1 className="mt-3 text-3xl font-bold text-slate-900 md:text-4xl">Kiểm tra trước khi chuyển tiền</h1>
            <p className="mt-4 max-w-3xl leading-7 text-slate-600">Tải lên ảnh chụp hội thoại, thông tin giao dịch hoặc nội dung liên quan để tạo hồ sơ kiểm tra ScamGuard AI.</p>
          </div>
          <UploadPanel />
        </div>
      </main>
    </>
  );
}
