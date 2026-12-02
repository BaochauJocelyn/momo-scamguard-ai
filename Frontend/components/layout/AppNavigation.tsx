"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ShieldCheck,
  LayoutDashboard,
  UploadCloud,
  MessageSquareText,
  Wallet,
  Network,
  FileChartColumnIncreasing,
} from "lucide-react";

const links = [
  { href: "/", label: "Tổng quan", icon: LayoutDashboard },
  { href: "/upload", label: "Tải bằng chứng", icon: UploadCloud },
  { href: "/context", label: "Scam Context AI", icon: MessageSquareText },
  { href: "/payment", label: "Payment Consistency", icon: Wallet },
  { href: "/network", label: "Scam Network", icon: Network },
  { href: "/report", label: "Báo cáo rủi ro", icon: FileChartColumnIncreasing },
];

export default function AppNavigation() {
  const pathname = usePathname();

  return (
    <header className="site-header sticky top-0 z-40 border-b backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-3 md:flex-row md:items-center md:justify-between md:px-6">
        <Link href="/" aria-label="ScamGuard AI - Trang tổng quan" className="flex w-fit shrink-0 items-center gap-3 text-white">
          <span className="brand-mark"><ShieldCheck size={23} strokeWidth={2.15} /></span>
          <span className="block whitespace-nowrap text-[16px] font-extrabold tracking-[0.045em]">SCAMGUARD AI</span>
        </Link>

        <nav aria-label="Điều hướng chính" className="flex min-w-0 gap-1 overflow-x-auto pb-1 md:justify-end md:pb-0">
          {links.map(({ href, label, icon: Icon }) => {
            const active = pathname === href;
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                className={`nav-link inline-flex shrink-0 items-center gap-2 rounded-xl px-3 py-2 text-[13px] font-semibold transition-colors md:px-3.5 md:text-sm ${active ? "nav-link-active" : "nav-link-idle"}`}
              >
                <Icon size={16} strokeWidth={1.9} />
                <span>{label}</span>
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
