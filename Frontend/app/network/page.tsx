"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Filter,
  FileText,
  Info,
  Landmark,
  Link2,
  Network,
  Phone,
  Search,
  Globe,
  X,
} from "lucide-react";
import AppNavigation from "@/components/layout/AppNavigation";
import NetworkGraph from "@/components/NetworkGraph";
import { DEMO_NODES, DEMO_EDGES } from "@/components/networkData";
import type { EntityType } from "@/components/networkData";

function getEntityLabel(type: EntityType): string {
  switch (type) {
    case "phone": return "Số điện thoại";
    case "bank_account": return "Tài khoản ngân hàng";
    case "url": return "Địa chỉ website";
    case "report": return "Báo cáo";
    default: return "Không xác định";
  }
}

const statistics = [
  { label: "Tổng số thực thể", value: DEMO_NODES.length, icon: Network },
  { label: "Số điện thoại", value: DEMO_NODES.filter((node) => node.type === "phone").length, icon: Phone },
  { label: "Tài khoản ngân hàng", value: DEMO_NODES.filter((node) => node.type === "bank_account").length, icon: Landmark },
  { label: "Địa chỉ website", value: DEMO_NODES.filter((node) => node.type === "url").length, icon: Globe },
  { label: "Báo cáo", value: DEMO_NODES.filter((node) => node.type === "report").length, icon: FileText },
  { label: "Mối quan hệ", value: DEMO_EDGES.length, icon: Link2 },
];

export default function NetworkPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);

  const filteredEntities = useMemo(() => {
    const keyword = searchQuery.trim().toLocaleLowerCase("vi-VN");
    return DEMO_NODES.filter((node) => {
      const matchesType = typeFilter === "all" || node.type === typeFilter;
      const searchable = [node.label, node.description, node.source, node.type]
        .filter(Boolean).join(" ").toLocaleLowerCase("vi-VN");
      return matchesType && (!keyword || searchable.includes(keyword));
    });
  }, [searchQuery, typeFilter]);

  const matchedIds = useMemo(
    () => new Set(filteredEntities.map((node) => node.id)),
    [filteredEntities],
  );

  const graphEdges = useMemo(
    () => DEMO_EDGES.filter((edge) => matchedIds.has(edge.source) || matchedIds.has(edge.target)),
    [matchedIds],
  );

  const graphNodeIds = useMemo(() => {
    const ids = new Set(matchedIds);
    graphEdges.forEach((edge) => {
      ids.add(edge.source);
      ids.add(edge.target);
    });
    return ids;
  }, [matchedIds, graphEdges]);

  const graphNodes = useMemo(
    () => DEMO_NODES.filter((node) => graphNodeIds.has(node.id)),
    [graphNodeIds],
  );

  useEffect(() => {
    if (selectedNodeId && !graphNodes.some((node) => node.id === selectedNodeId)) {
      setSelectedNodeId(null);
    }
  }, [selectedNodeId, graphNodes]);

  return (
    <>
      <AppNavigation />
      <main className="min-h-screen bg-slate-50 p-4 md:p-8">
        <div className="mx-auto max-w-7xl">
          <div className="mb-8 flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-100 text-blue-600"><Network size={26} /></div>
            <div>
              <p className="text-sm font-semibold text-blue-600">SCAMGUARD AI</p>
              <h1 className="text-3xl font-bold text-slate-900">Scam Network Intelligence</h1>
            </div>
          </div>

          <p className="mb-6 max-w-3xl leading-7 text-slate-600">
            Khám phá mối quan hệ giữa số điện thoại, tài khoản ngân hàng, địa chỉ website và các hồ sơ được ghi nhận thông qua Knowledge Graph.
          </p>

          <div className="mb-8 flex items-start gap-3 rounded-xl border border-blue-200 bg-blue-50 p-4 text-blue-800">
            <Info className="mt-0.5 shrink-0" />
            <div>
              <p className="font-semibold">Bộ dữ liệu minh họa</p>
              <p className="mt-1 text-sm leading-6">
                Các thực thể và mối quan hệ hiện tại là dữ liệu Demo dùng để kiểm thử giao diện. Chúng không phải hồ sơ lừa đảo đã được xác minh và không được dùng để kết luận một cá nhân hoặc tài khoản có hành vi lừa đảo.
              </p>
            </div>
          </div>

          <div className="mb-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {statistics.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <div className="flex items-center justify-between">
                    <p className="text-sm text-slate-500">{item.label}</p>
                    <div className="rounded-xl bg-blue-50 p-2 text-blue-600"><Icon size={21} /></div>
                  </div>
                  <h2 className="mt-4 text-3xl font-bold text-slate-900">{item.value}</h2>
                </div>
              );
            })}
          </div>

          <section className="mb-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-4">
              <h2 className="text-lg font-bold">Tìm kiếm thực thể</h2>
              <p className="mt-1 text-sm text-slate-500">Tìm theo định danh, mô tả hoặc nguồn dữ liệu.</p>
            </div>
            <div className="grid gap-4 md:grid-cols-[1fr_240px]">
              <div className="relative">
                <Search size={19} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                  placeholder="Tìm số điện thoại, tài khoản, URL, báo cáo..."
                  className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-10 pr-10 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
                {searchQuery && (
                  <button type="button" onClick={() => setSearchQuery("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700" aria-label="Xóa tìm kiếm"><X size={18} /></button>
                )}
              </div>
              <div className="relative">
                <Filter size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <select value={typeFilter} onChange={(event) => setTypeFilter(event.target.value)} className="w-full appearance-none rounded-xl border border-slate-200 bg-white py-3 pl-10 pr-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100">
                  <option value="all">Tất cả loại thực thể</option>
                  <option value="phone">Số điện thoại</option>
                  <option value="bank_account">Tài khoản ngân hàng</option>
                  <option value="url">Địa chỉ website</option>
                  <option value="report">Báo cáo</option>
                </select>
              </div>
            </div>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm text-slate-500">Tìm thấy <strong className="text-slate-800">{filteredEntities.length}</strong> / {DEMO_NODES.length} thực thể.</p>
              {(searchQuery || typeFilter !== "all") && (
                <button type="button" onClick={() => { setSearchQuery(""); setTypeFilter("all"); setSelectedNodeId(null); }} className="text-sm font-medium text-blue-600 hover:text-blue-800">Xóa bộ lọc</button>
              )}
            </div>
          </section>

          <section className="mb-8">
            <NetworkGraph nodes={graphNodes} edges={graphEdges} selectedNodeId={selectedNodeId} onSelectNode={setSelectedNodeId} />
            {(searchQuery || typeFilter !== "all") && graphNodes.length > filteredEntities.length && (
              <p className="mt-3 text-xs text-slate-500">Đồ thị vẫn hiển thị các thực thể có liên kết trực tiếp để giữ ngữ cảnh quan hệ; bảng bên dưới chỉ liệt kê những thực thể khớp bộ lọc.</p>
            )}
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="mb-6">
              <h2 className="text-xl font-bold">Danh sách thực thể</h2>
              <p className="mt-2 text-sm text-slate-500">Chọn một thực thể để làm nổi bật node tương ứng trên đồ thị và xem mối quan hệ.</p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[650px] text-left">
                <thead><tr className="border-b border-slate-200 text-sm text-slate-500"><th className="px-4 py-3">Định danh</th><th className="px-4 py-3">Loại</th><th className="px-4 py-3">Nguồn</th><th className="px-4 py-3">Trạng thái</th></tr></thead>
                <tbody>
                  {filteredEntities.length > 0 ? filteredEntities.map((node) => (
                    <tr key={node.id} onClick={() => setSelectedNodeId(node.id)} className={`cursor-pointer border-b border-slate-100 transition ${selectedNodeId === node.id ? "bg-blue-50" : "hover:bg-slate-50"}`}>
                      <td className="px-4 py-4"><button type="button" onClick={() => setSelectedNodeId(node.id)} className="text-left font-semibold text-slate-800 hover:text-blue-600">{node.label}</button></td>
                      <td className="px-4 py-4 text-sm text-slate-600">{getEntityLabel(node.type)}</td>
                      <td className="px-4 py-4 text-sm text-slate-600">{node.source}</td>
                      <td className="px-4 py-4"><span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">{node.status}</span></td>
                    </tr>
                  )) : (
                    <tr><td colSpan={4} className="px-4 py-10 text-center text-sm text-slate-500">Không tìm thấy thực thể phù hợp. Hãy thử từ khóa hoặc bộ lọc khác.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>

          <div className="mt-8 rounded-xl border border-amber-200 bg-amber-50 p-5">
            <h3 className="font-semibold text-amber-800">Lưu ý quan trọng</h3>
            <p className="mt-2 text-sm leading-6 text-amber-700">Việc hai thực thể có mối liên hệ không tự động chứng minh hoạt động lừa đảo. Các quan hệ cần được xác minh bằng bằng chứng độc lập trước khi sử dụng để đánh giá rủi ro.</p>
          </div>
        </div>
      </main>
    </>
  );
}
