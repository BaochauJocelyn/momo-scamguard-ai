export type EntityType = "phone" | "bank_account" | "url" | "report";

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
