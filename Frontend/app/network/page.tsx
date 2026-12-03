"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle, Filter, FileText, Info, Landmark, Link2, Network,
  Phone, Search, Globe, X, LoaderCircle,
} from "lucide-react";
import AppNavigation from "@/components/layout/AppNavigation";
import NetworkGraph from "@/components/NetworkGraph";
import type { NetworkAnalysis } from "@/services/api";
import type { EntityType, NetworkEdge, NetworkNode } from "@/components/networkData";

function toEntityType(value: string): EntityType {
  if (value === "phone_numbers" || value === "phone") return "phone";
  if (value === "bank_accounts" || value === "bank_account") return "bank_account";
  if (value === "urls" || value === "url") return "url";
  return "report";
}

function getEntityLabel(type: EntityType): string {
  switch (type) {
    case "phone": return "Số điện thoại";
    case "bank_account": return "Tài khoản ngân hàng";
    case "url": return "Địa chỉ website";
    case "report": return "Thông tin khác";
  }
}

export default function NetworkPage() {
  const [caseId, setCaseId] = useState("");
  const [analysis, setAnalysis] = useState<NetworkAnalysis | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function loadNetwork() {
      try {
        const id = sessionStorage.getItem("scamguard_active_case_id") || "";
        if (!id) throw new Error("Chưa có hồ sơ đang hoạt động. Hãy tải ảnh trước.");
        setCaseId(id);
        const { analyzeNetwork } = await import("@/services/api");
        const result = await analyzeNetwork(id);
        if (!cancelled) setAnalysis(result);
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : "Không thể tải dữ liệu Network.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void loadNetwork();
    return () => { cancelled = true; };
  }, []);

  const nodes = useMemo<NetworkNode[]>(() => {
    if (!analysis?.related_entities?.length) return [];
    const messageId = "case-message";
    const entityNodes = analysis.related_entities.map((entity, index) => ({
      id: `entity-${index}`,
      label: entity.value,
      type: toEntityType(entity.entity_type),
      description: `Thực thể được trích xuất từ ${entity.source === "extracted_text" ? "nội dung hội thoại hoặc ảnh" : entity.source}. Chưa xác minh độc lập.`,
      status: "Chưa xác minh",
      source: entity.source,
    }));
    return [
      {
        id: messageId,
        label: `Case ${caseId.slice(-8)}`,
        type: "report",
        description: "Nội dung đầu vào của hồ sơ hiện tại.",
        status: "Hồ sơ đang phân tích",
        source: caseId,
      },
      ...entityNodes,
    ];
  }, [analysis, caseId]);

  const edges = useMemo<NetworkEdge[]>(() => {
    if (!analysis?.relationships?.length) return [];
    return analysis.relationships.map((relationship, index) => {
      const sourceIndex = analysis.related_entities.findIndex((item) => item.value === relationship.source);
      return {
        id: `relationship-${index}`,
        source: sourceIndex >= 0 ? `entity-${sourceIndex}` : "case-message",
        target: "case-message",
        relationship: relationship.relationship_type,
      };
    }).filter((edge) => edge.source !== "case-message");
  }, [analysis]);

  const filteredEntities = useMemo(() => {
    const entityNodes = nodes.filter((node) => node.id !== "case-message");
    const keyword = searchQuery.trim().toLocaleLowerCase("vi-VN");
    return entityNodes.filter((node) => {
      const matchesType = typeFilter === "all" || node.type === typeFilter;
      const searchable = [node.label, node.description, node.source, node.type].join(" ").toLocaleLowerCase("vi-VN");
      return matchesType && (!keyword || searchable.includes(keyword));
    });
  }, [nodes, searchQuery, typeFilter]);

  const graphNodes = useMemo(() => {
    if (!filteredEntities.length) return [];
    const ids = new Set(filteredEntities.map((node) => node.id));
    const connected = edges.filter((edge) => ids.has(edge.source));
    const graphIds = new Set(ids);
    connected.forEach((edge) => graphIds.add(edge.target));
    return nodes.filter((node) => graphIds.has(node.id));
  }, [filteredEntities, edges, nodes]);

  const graphEdges = useMemo(() => edges.filter((edge) => graphNodes.some((node) => node.id === edge.source) && graphNodes.some((node) => node.id === edge.target)), [edges, graphNodes]);

  useEffect(() => {
    if (selectedNodeId && !graphNodes.some((node) => node.id === selectedNodeId)) setSelectedNodeId(null);
  }, [selectedNodeId, graphNodes]);

  const stats = [
    { label: "Tổng số thực thể", value: analysis?.related_entities?.length ?? 0, icon: Network },
    { label: "Số điện thoại", value: analysis?.related_entities?.filter((item) => toEntityType(item.entity_type) === "phone").length ?? 0, icon: Phone },
    { label: "Tài khoản ngân hàng", value: analysis?.related_entities?.filter((item) => toEntityType(item.entity_type) === "bank_account").length ?? 0, icon: Landmark },
    { label: "Địa chỉ website", value: analysis?.related_entities?.filter((item) => toEntityType(item.entity_type) === "url").length ?? 0, icon: Globe },
    { label: "Mối liên kết cùng tin nhắn", value: analysis?.relationships?.length ?? 0, icon: Link2 },
    { label: "Trạng thái", value: analysis?.entity_status === "AVAILABLE" ? "Có dữ liệu" : "Chưa đủ", icon: FileText },
  ];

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
          <p className="mb-6 max-w-3xl leading-7 text-slate-600">Các thực thể được trích xuất từ hồ sơ hiện tại và những liên kết có căn cứ trong cùng nội dung.</p>

          {loading && <div className="flex items-center gap-3 rounded-xl border bg-white p-5 text-slate-600"><LoaderCircle className="animate-spin" /> Đang phân tích Network từ Backend...</div>}
          {error && !loading && <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-5 text-amber-900"><AlertCircle className="shrink-0" /><div><p className="font-semibold">Chưa thể tải dữ liệu Network</p><p className="mt-1 text-sm">{error}</p><Link href="/upload" className="mt-3 inline-block text-sm font-semibold underline">Quay lại trang Upload</Link></div></div>}

          {analysis && !loading && !error && <>
            <div className="mb-6 rounded-xl border border-amber-200 bg-amber-50 p-4 text-amber-900">
              <div className="flex items-start gap-3"><Info className="mt-0.5 shrink-0" /><div><p className="font-semibold">Phạm vi dữ liệu hiện tại</p><p className="mt-1 text-sm leading-6">Network hiện chỉ liên kết các thực thể được trích xuất từ cùng một nội dung. Hệ thống chưa truy vấn cơ sở dữ liệu báo cáo bên ngoài; việc xuất hiện cùng tin nhắn không chứng minh các thực thể có quan hệ thực tế hoặc có hành vi lừa đảo.</p></div></div>
            </div>

            <div className="mb-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {stats.map((item) => { const Icon = item.icon; return <div key={item.label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex items-center justify-between"><p className="text-sm text-slate-500">{item.label}</p><div className="rounded-xl bg-blue-50 p-2 text-blue-600"><Icon size={21} /></div></div><h2 className="mt-4 text-2xl font-bold text-slate-900">{item.value}</h2></div>; })}
            </div>

            <section className="mb-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="mb-4"><h2 className="text-lg font-bold">Tìm kiếm thực thể trong hồ sơ</h2><p className="mt-1 text-sm text-slate-500">Case ID: <span className="font-semibold text-slate-700">{caseId}</span></p></div>
              <div className="grid gap-4 md:grid-cols-[1fr_240px]">
                <div className="relative"><Search size={19} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><input type="text" value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} placeholder="Tìm số điện thoại, tài khoản, URL..." className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-10 pr-10 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" />{searchQuery && <button type="button" onClick={() => setSearchQuery("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700" aria-label="Xóa tìm kiếm"><X size={18} /></button>}</div>
                <div className="relative"><Filter size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><select value={typeFilter} onChange={(event) => setTypeFilter(event.target.value)} className="w-full appearance-none rounded-xl border border-slate-200 bg-white py-3 pl-10 pr-3 text-sm outline-none focus:border-blue-500"><option value="all">Tất cả loại thực thể</option><option value="phone">Số điện thoại</option><option value="bank_account">Tài khoản ngân hàng</option><option value="url">Địa chỉ website</option></select></div>
              </div>
              <p className="mt-4 text-sm text-slate-500">Tìm thấy <strong className="text-slate-800">{filteredEntities.length}</strong> / {analysis.related_entities.length} thực thể.</p>
            </section>

            {analysis.related_entities.length > 0 ? <>
              <section className="mb-8"><NetworkGraph nodes={graphNodes} edges={graphEdges} selectedNodeId={selectedNodeId} onSelectNode={setSelectedNodeId} /></section>
              <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"><div className="mb-6"><h2 className="text-xl font-bold">Danh sách thực thể</h2><p className="mt-2 text-sm text-slate-500">Dữ liệu được trích xuất từ hồ sơ này; trạng thái danh tính và tài khoản chưa được xác minh.</p></div>
                <div className="overflow-x-auto"><table className="w-full min-w-[650px] text-left"><thead><tr className="border-b border-slate-200 text-sm text-slate-500"><th className="px-4 py-3">Định danh</th><th className="px-4 py-3">Loại</th><th className="px-4 py-3">Nguồn</th><th className="px-4 py-3">Trạng thái</th></tr></thead><tbody>{filteredEntities.map((node) => <tr key={node.id} onClick={() => setSelectedNodeId(node.id)} className={`cursor-pointer border-b border-slate-100 transition ${selectedNodeId === node.id ? "bg-blue-50" : "hover:bg-slate-50"}`}><td className="px-4 py-4"><button type="button" onClick={() => setSelectedNodeId(node.id)} className="text-left font-semibold text-slate-800 hover:text-blue-600">{node.label}</button></td><td className="px-4 py-4 text-sm text-slate-600">{getEntityLabel(node.type)}</td><td className="px-4 py-4 text-sm text-slate-600">{node.source}</td><td className="px-4 py-4"><span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">{node.status}</span></td></tr>)}</tbody></table></div>
              </section>
            </> : <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center"><Network className="mx-auto text-slate-300" size={34} /><h2 className="mt-3 font-bold text-slate-800">Chưa trích xuất được thực thể</h2><p className="mt-2 text-sm text-slate-500">Hãy kiểm tra ảnh và nội dung OCR trong trang Scam Context AI.</p><Link href="/context" className="mt-4 inline-flex text-sm font-semibold text-blue-600 hover:underline">Mở Scam Context AI</Link></div>}
            {analysis.findings?.length > 0 && <div className="mt-6 rounded-xl border border-slate-200 bg-white p-5"><h3 className="font-semibold text-slate-800">Ghi chú phân tích</h3><ul className="mt-2 space-y-2 text-sm text-slate-600">{analysis.findings.map((finding, index) => <li key={index}>• {finding}</li>)}</ul></div>}
          </>}
        </div>
      </main>
    </>
  );
}
