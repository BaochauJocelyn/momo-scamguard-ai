import Link from "next/link";
import {
  ArrowRight,
  FileChartColumnIncreasing,
  MessageSquareText,
  Network,
  ShieldCheck,
  UploadCloud,
  Wallet,
  ScanSearch,
  GitBranch,
} from "lucide-react";
import AppNavigation from "@/components/layout/AppNavigation";

const modules = [
  {
    href: "/upload",
    title: "Tải lên bằng chứng",
    description: "Tạo hồ sơ kiểm tra từ ảnh chụp hội thoại và nội dung liên quan.",
    icon: UploadCloud,
  },
  {
    href: "/context",
    title: "Scam Context AI",
    description: "Phân tích ngữ cảnh, dấu hiệu đáng ngờ và thông tin được trích xuất.",
    icon: MessageSquareText,
  },
  {
    href: "/payment",
    title: "Payment Consistency",
    description: "Đối chiếu thông tin người nhận và nội dung thanh toán.",
    icon: Wallet,
  },
  {
    href: "/network",
    title: "Scam Network Intelligence",
    description: "Khám phá mối liên hệ giữa các thực thể và bằng chứng liên quan.",
    icon: Network,
  },
  {
    href: "/report",
    title: "Unified Risk Report",
    description: "Tổng hợp kết quả kiểm tra và khuyến nghị theo từng hồ sơ.",
    icon: FileChartColumnIncreasing,
  },
];

const workflow = [
  { title: "Tiếp nhận bằng chứng", caption: "Ảnh chụp và hội thoại", icon: ScanSearch },
  { title: "Phân tích và đối chiếu", caption: "Ngữ cảnh · Thanh toán · Mạng lưới", icon: GitBranch },
  { title: "Tổng hợp đánh giá", caption: "Bằng chứng và khuyến nghị", icon: ShieldCheck },
];

export default function HomePage() {
  return (
    <>
      <AppNavigation />
      <main className="home-shell min-h-screen px-4 py-8 md:px-6 md:py-12">
        <div className="mx-auto max-w-7xl">
          <section className="home-hero">
            <div className="relative z-10 max-w-full">
              <div className="home-eyebrow">
                <span className="home-eyebrow-dot" aria-hidden="true" />
                AN TOÀN HƠN TRƯỚC KHI THANH TOÁN
              </div>

              <h1 className="home-hero-title">Hiểu rõ rủi ro trước khi chuyển tiền</h1>

              <p className="home-hero-description">
                Kiểm tra bằng chứng, phân tích ngữ cảnh và đối chiếu thông tin thanh toán trong một quy trình thống nhất — giúp bạn có thêm cơ sở trước khi quyết định chuyển tiền.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link href="/upload" className="home-primary-action">
                  Bắt đầu kiểm tra <ArrowRight size={17} />
                </Link>
                <span className="text-xs font-medium text-[#b59eaf]">Một hồ sơ · Nhiều góc nhìn kiểm tra</span>
              </div>

              <div className="home-process" aria-label="Quy trình kiểm tra">
                {workflow.map(({ title, caption, icon: Icon }, index) => (
                  <div key={title} className="home-process-step">
                    <span className="home-process-icon"><Icon size={19} /></span>
                    <span className="min-w-0">
                      <span className="home-process-title block">{String(index + 1).padStart(2, "0")} · {title}</span>
                      <span className="home-process-caption block">{caption}</span>
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </section>

          <section className="mt-10 md:mt-12">
            <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="mb-1 text-xs font-bold uppercase tracking-[0.15em] text-[#ec78ad]">Không gian làm việc</p>
                <h2 className="home-section-title">Các module kiểm tra</h2>
                <p className="mt-1.5 text-sm text-slate-500">Chọn một module để tiếp tục quy trình theo hồ sơ.</p>
              </div>
              <span className="hidden rounded-full border border-[#563047] bg-[#211522] px-3 py-1.5 text-xs font-semibold text-[#d7b4ca] sm:inline-flex">SCAMGUARD AI</span>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {modules.map(({ href, title, description, icon: Icon }) => (
                <Link key={href} href={href} className="home-module-card group p-5 md:p-6">
                  <div className="mb-5 flex items-center justify-between">
                    <span className="home-module-icon"><Icon size={22} strokeWidth={1.9} /></span>
                    <ArrowRight size={17} className="text-[#8e6d85] transition group-hover:translate-x-1 group-hover:text-[#ff83b9]" />
                  </div>
                  <h3 className="home-module-title">{title}</h3>
                  <p className="home-module-description mt-2 min-h-[44px]">{description}</p>
                  <span className="home-module-link mt-5 inline-flex items-center gap-2">Mở module <ArrowRight size={14} /></span>
                </Link>
              ))}
            </div>
          </section>

          <p className="mx-auto mt-9 max-w-4xl text-center text-xs leading-6 text-[#887987]">
            Kết quả kiểm tra là thông tin hỗ trợ tham khảo dựa trên dữ liệu được cung cấp; hãy xác minh thông tin người nhận qua kênh chính thức trước khi thực hiện giao dịch.
          </p>
        </div>
      </main>
    </>
  );
}
