// ==========================================
// 1. NETWORK DATA TYPES
// ==========================================

export type EntityType =
  | "phone"
  | "bank_account"
  | "url"
  | "report";

export type NetworkNode = {
  id: string;
  label: string;
  type: EntityType;
  description: string;
  status: string;
  source: string;
};

export type NetworkEdge = {
  id: string;
  source: string;
  target: string;
  relationship: string;
};

// ==========================================
// 2. DEMO NODES
// ==========================================

export const DEMO_NODES: NetworkNode[] = [

  {
    id: "report-001",
    label: "Report 001",
    type: "report",
    description:
      "Synthetic demonstration report containing sample entities.",
    status: "Demo data - Unverified",
    source: "DEMO-001",
  },

  {
    id: "report-002",
    label: "Report 002",
    type: "report",
    description:
      "A second synthetic report for demonstrating entity relationships.",
    status: "Demo data - Unverified",
    source: "DEMO-002",
  },

  {
    id: "phone-001",
    label: "09xx xxx 001",
    type: "phone",
    description:
      "Placeholder phone number used in demonstration data.",
    status: "Unverified",
    source: "DEMO-001, DEMO-002",
  },

  {
    id: "account-001",
    label: "DEMO-ACC-001",
    type: "bank_account",
    description:
      "Synthetic bank account identifier.",
    status: "Unverified",
    source: "DEMO-001",
  },

  {
    id: "account-002",
    label: "DEMO-ACC-002",
    type: "bank_account",
    description:
      "Another synthetic bank account identifier.",
    status: "Unverified",
    source: "DEMO-002",
  },

  {
    id: "url-001",
    label: "shop-demo.example",
    type: "url",
    description:
      "Reserved example domain used for demonstration.",
    status: "Demo URL",
    source: "DEMO-001",
  },

  {
    id: "url-002",
    label: "verify-demo.example",
    type: "url",
    description:
      "Reserved example domain used for demonstration.",
    status: "Demo URL",
    source: "DEMO-002",
  },

];

// ==========================================
// 3. DEMO EDGES
// ==========================================

export const DEMO_EDGES: NetworkEdge[] = [

  {
    id: "edge-001",
    source: "report-001",
    target: "phone-001",
    relationship: "mentions",
  },

  {
    id: "edge-002",
    source: "report-001",
    target: "account-001",
    relationship: "mentions",
  },

  {
    id: "edge-003",
    source: "report-001",
    target: "url-001",
    relationship: "contains",
  },

  {
    id: "edge-004",
    source: "report-002",
    target: "phone-001",
    relationship: "mentions",
  },

  {
    id: "edge-005",
    source: "report-002",
    target: "account-002",
    relationship: "mentions",
  },

  {
    id: "edge-006",
    source: "report-002",
    target: "url-002",
    relationship: "contains",
  },

];