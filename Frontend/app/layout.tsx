import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ScamGuard AI | Kiểm tra rủi ro trước khi chuyển tiền",
  description: "Kiểm tra bằng chứng, phân tích ngữ cảnh và đối chiếu thông tin thanh toán với ScamGuard AI.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi">
      <body>{children}</body>
    </html>
  );
}
