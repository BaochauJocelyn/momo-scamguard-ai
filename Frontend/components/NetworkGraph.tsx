"use client";

import { useEffect, useRef } from "react";
import cytoscape from "cytoscape";
import {
  Network,
  Phone,
  Landmark,
  Globe,
  FileText,
  Info,
  ArrowRight,
  ArrowLeft,
  X,
} from "lucide-react";
import type { NetworkNode, NetworkEdge, EntityType } from "@/components/networkData";

type Props = {
  nodes: NetworkNode[];
  edges: NetworkEdge[];
  selectedNodeId: string | null;
  onSelectNode: (id: string | null) => void;
};

function getEntityTypeLabel(type: EntityType): string {
  switch (type) {
    case "phone": return "Số điện thoại";
    case "bank_account": return "Tài khoản ngân hàng";
    case "url": return "Địa chỉ website";
    case "report": return "Báo cáo";
    default: return "Không xác định";
  }
}

function EntityIcon({ type }: { type: EntityType }) {
  switch (type) {
    case "phone": return <Phone size={20} />;
    case "bank_account": return <Landmark size={20} />;
    case "url": return <Globe size={20} />;
    case "report": return <FileText size={20} />;
    default: return <Network size={20} />;
  }
}

export default function NetworkGraph({ nodes, edges, selectedNodeId, onSelectNode }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const cyRef = useRef<cytoscape.Core | null>(null);

  const selectedNode = nodes.find((node) => node.id === selectedNodeId) ?? null;

  const relatedRelationships: Array<{
    edge: NetworkEdge;
    neighbor: NetworkNode;
    direction: "incoming" | "outgoing";
  }> = [];

  if (selectedNode) {
    edges.forEach((edge) => {
      if (edge.source === selectedNode.id) {
        const neighbor = nodes.find((node) => node.id === edge.target);
        if (neighbor) relatedRelationships.push({ edge, neighbor, direction: "outgoing" });
      } else if (edge.target === selectedNode.id) {
        const neighbor = nodes.find((node) => node.id === edge.source);
        if (neighbor) relatedRelationships.push({ edge, neighbor, direction: "incoming" });
      }
    });
  }

  useEffect(() => {
    const container = containerRef.current;
    if (!container || nodes.length === 0) return;

    const elements = [
      ...nodes.map((node) => ({ data: { id: node.id, label: node.label, type: node.type } })),
      ...edges.map((edge) => ({ data: { id: edge.id, source: edge.source, target: edge.target, label: edge.relationship } })),
    ];

    const cy = cytoscape({
      container,
      elements,
      layout: {
        name: "cose",
        animate: false,
        fit: true,
        padding: 40,
        nodeRepulsion: 7000,
        idealEdgeLength: 120,
      },
      userZoomingEnabled: true,
      userPanningEnabled: true,
      boxSelectionEnabled: false,
      style: [
        {
          selector: "node",
          style: {
            label: "data(label)",
            width: 55,
            height: 55,
            "background-color": "#3B1B31",
            "border-width": 2,
            "border-color": "#E85A9C",
            "font-size": 10,
            color: "#F8EAF2",
            "font-weight": "bold",
            "text-valign": "bottom",
            "text-halign": "center",
            "text-margin-y": 8,
            "text-wrap": "wrap",
            "text-max-width": "100px",
            "overlay-opacity": 0,
          },
        },
        { selector: 'node[type = "phone"]', style: { "background-color": "#3B1B31", "border-color": "#F06AA8" } },
        { selector: 'node[type = "bank_account"]', style: { "background-color": "#19352D", "border-color": "#5DD6A6" } },
        { selector: 'node[type = "url"]', style: { "background-color": "#29213A", "border-color": "#A78BFA" } },
        { selector: 'node[type = "report"]', style: { shape: "round-rectangle", width: 90, height: 48, "background-color": "#3C2D1A", "border-color": "#E9B85F" } },
        {
          selector: "edge",
          style: {
            width: 2,
            "line-color": "#80506F",
            "target-arrow-color": "#B06B91",
            "target-arrow-shape": "triangle",
            "curve-style": "bezier",
            label: "data(label)",
            "font-size": 8,
            color: "#C5AFC0",
            "text-background-color": "#1B121C",
            "text-background-opacity": 1,
            "text-background-padding": "3px",
          },
        },
        { selector: "node:selected", style: { "border-width": 5, "border-color": "#FF91C3" } },
      ],
    });

    cyRef.current = cy;

    cy.on("tap", "node", (event) => {
      const clickedNode = event.target;
      cy.nodes().unselect();
      clickedNode.select();
      onSelectNode(clickedNode.id());
    });

    cy.on("tap", (event) => {
      if (event.target === cy) {
        cy.nodes().unselect();
        onSelectNode(null);
      }
    });

    return () => {
      cy.destroy();
      cyRef.current = null;
    };
  }, [nodes, edges, onSelectNode]);

  useEffect(() => {
    const cy = cyRef.current;
    if (!cy) return;
    cy.nodes().unselect();
    if (selectedNodeId) {
      const target = cy.getElementById(selectedNodeId);
      if (target.length > 0) target.select();
    }
  }, [selectedNodeId, nodes]);

  function handleFitGraph() {
    cyRef.current?.fit(undefined, 40);
  }

  function handleZoomIn() {
    const cy = cyRef.current;
    if (!cy) return;
    cy.zoom({
      level: Math.min(cy.zoom() * 1.2, 2),
      renderedPosition: { x: cy.width() / 2, y: cy.height() / 2 },
    });
  }

  function handleZoomOut() {
    const cy = cyRef.current;
    if (!cy) return;
    cy.zoom({
      level: Math.max(cy.zoom() / 1.2, 0.3),
      renderedPosition: { x: cy.width() / 2, y: cy.height() / 2 },
    });
  }

  if (nodes.length === 0) {
    return (
      <div className="flex min-h-96 items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white">
        <div className="text-center">
          <Network size={40} className="mx-auto text-slate-400" />
          <h3 className="mt-4 font-semibold">Không có dữ liệu đồ thị</h3>
          <p className="mt-2 text-sm text-slate-500">Không tìm thấy thực thể phù hợp với bộ lọc hiện tại.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
      <section className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold">Đồ thị quan hệ thực thể</h2>
            <p className="mt-1 text-sm text-slate-500">Chọn một node để xem thông tin và các mối quan hệ.</p>
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={handleZoomIn} className="rounded-lg border px-3 py-2 text-sm hover:bg-slate-50" aria-label="Phóng to">+</button>
            <button type="button" onClick={handleZoomOut} className="rounded-lg border px-3 py-2 text-sm hover:bg-slate-50" aria-label="Thu nhỏ">−</button>
            <button type="button" onClick={handleFitGraph} className="rounded-lg border px-3 py-2 text-sm hover:bg-slate-50">Căn chỉnh đồ thị</button>
          </div>
        </div>

        <div ref={containerRef} className="h-[480px] w-full rounded-xl border border-slate-100 bg-slate-50" />

        <div className="mt-5 flex flex-wrap gap-4">
          <div className="flex items-center gap-2"><span className="h-3 w-3 rounded-full bg-blue-500" /><span className="text-xs text-slate-600">Số điện thoại</span></div>
          <div className="flex items-center gap-2"><span className="h-3 w-3 rounded-full bg-emerald-500" /><span className="text-xs text-slate-600">Tài khoản ngân hàng</span></div>
          <div className="flex items-center gap-2"><span className="h-3 w-3 rounded-full bg-violet-500" /><span className="text-xs text-slate-600">Địa chỉ website</span></div>
          <div className="flex items-center gap-2"><span className="h-3 w-3 rounded-sm bg-amber-500" /><span className="text-xs text-slate-600">Báo cáo</span></div>
        </div>
        <p className="mt-4 text-xs text-slate-400">Có thể kéo node để sắp xếp lại, dùng con lăn chuột để phóng to hoặc thu nhỏ.</p>
      </section>

      <aside className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold">Chi tiết thực thể</h2>
          {selectedNode && <button type="button" onClick={() => onSelectNode(null)} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700" aria-label="Bỏ chọn thực thể"><X size={18} /></button>}
        </div>

        {selectedNode ? (
          <div className="mt-6">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 text-blue-600"><EntityIcon type={selectedNode.type} /></div>
            <p className="mt-5 text-sm text-slate-500">Loại thực thể</p>
            <h3 className="mt-1 text-lg font-bold">{getEntityTypeLabel(selectedNode.type)}</h3>
            <p className="mt-5 text-sm text-slate-500">Định danh</p>
            <p className="mt-1 break-all font-semibold">{selectedNode.label}</p>
            <div className="mt-5 rounded-xl bg-slate-50 p-4">
              <p className="text-sm font-semibold">Mô tả</p>
              <p className="mt-2 text-sm leading-6 text-slate-600">{selectedNode.description}</p>
            </div>
            <div className="mt-5"><p className="text-sm text-slate-500">Trạng thái</p><p className="mt-1 text-sm font-semibold">{selectedNode.status}</p></div>
            <div className="mt-5"><p className="text-sm text-slate-500">Nguồn dữ liệu</p><p className="mt-1 break-words text-sm font-semibold">{selectedNode.source}</p></div>

            <div className="mt-7 border-t border-slate-200 pt-5">
              <div className="flex items-center justify-between">
                <h3 className="font-bold">Các mối quan hệ</h3>
                <span className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700">{relatedRelationships.length}</span>
              </div>
              {relatedRelationships.length > 0 ? (
                <div className="mt-4 space-y-3">
                  {relatedRelationships.map(({ edge, neighbor, direction }) => (
                    <div key={edge.id} className="rounded-xl border border-slate-200 p-3">
                      <div className="flex items-center gap-2">
                        {direction === "outgoing" ? <ArrowRight size={16} className="shrink-0 text-blue-600" /> : <ArrowLeft size={16} className="shrink-0 text-emerald-600" />}
                        <p className="break-all text-sm font-semibold">{neighbor.label}</p>
                      </div>
                      <p className="mt-2 text-xs text-slate-500">{getEntityTypeLabel(neighbor.type)}</p>
                      <div className="mt-2"><span className="rounded-full bg-slate-100 px-2 py-1 text-xs text-slate-700">{edge.relationship}</span></div>
                      <p className="mt-2 text-xs text-slate-400">{direction === "outgoing" ? "Quan hệ đi từ thực thể này" : "Quan hệ đi đến thực thể này"}</p>
                    </div>
                  ))}
                </div>
              ) : <p className="mt-3 text-sm text-slate-500">Không tìm thấy mối quan hệ được khai báo cho thực thể này.</p>}
            </div>

            <div className="mt-6 rounded-xl border border-blue-100 bg-blue-50 p-4">
              <div className="flex items-center gap-2 text-blue-700"><Info size={18} /><span className="text-sm font-semibold">Thông tin</span></div>
              <p className="mt-2 text-sm text-blue-700">Đây là dữ liệu được trích xuất từ hồ sơ. Thực thể chưa được xác minh độc lập và không mặc định là có hành vi lừa đảo.</p>
            </div>
          </div>
        ) : (
          <div className="mt-10 text-center">
            <Network size={40} className="mx-auto text-slate-300" />
            <p className="mt-4 font-semibold text-slate-700">Chưa chọn thực thể</p>
            <p className="mt-2 text-sm text-slate-500">Chọn một node trên đồ thị hoặc một thực thể trong danh sách để xem chi tiết.</p>
          </div>
        )}
      </aside>
    </div>
  );
}
