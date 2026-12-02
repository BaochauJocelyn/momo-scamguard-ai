
import type { PaymentAnalysis } from "@/types/payment";

export const mockPaymentResult: PaymentAnalysis = {
  case_id: "CASE_DEMO_001",

  currency: "VND",

  overall_status: "NEEDS_VERIFICATION",

  agreed: {
    amount: 3000000,

    recipient: {
      name: "Nguyen A",
      bank_name: "Demo Bank",
      account_number: "DEMO-ACC-001",
    },

    purpose: "Dat coc mua laptop",
  },

  actual: {
    amount: 5000000,

    recipient: {
      name: "Nguyen B",
      bank_name: "Demo Bank",
      account_number: "DEMO-ACC-002",
    },

    purpose: "Dat coc mua laptop",

    source: "QR",
  },

  checks: {
    amount: {
      status: "MISMATCH",

      expected: "3.000.000 VND",
      actual: "5.000.000 VND",

      explanation:
        "So tien tren thong tin thanh toan cao hon so tien da thoa thuan.",
    },

    recipient: {
      status: "UNVERIFIED",

      expected: "Nguyen A",
      actual: "Nguyen B",

      explanation:
        "Ten nguoi nhan khac voi nguoi ban duoc nhac trong hoi thoai. Can xac minh moi quan he giua hai nguoi.",
    },

    purpose: {
      status: "MATCH",

      expected: "Dat coc mua laptop",
      actual: "Dat coc mua laptop",

      explanation:
        "Muc dich thanh toan phu hop voi noi dung thoa thuan.",
    },
  },
};
