import unittest
from unittest.mock import patch

from app.services.payment_service import analyze_payment, parse_amount_vnd
from app.services.ocr_service import OCRService


class PaymentServiceTests(unittest.TestCase):
    def test_vietnamese_amount_units(self):
        self.assertEqual(parse_amount_vnd("20 triệu"), 20_000_000)
        self.assertEqual(parse_amount_vnd("20 triêu"), 20_000_000)
        self.assertEqual(parse_amount_vnd("1,5 triệu"), 1_500_000)
        self.assertEqual(parse_amount_vnd("2.000.000 VND"), 2_000_000)

    def test_manual_payment_mismatch_is_reported(self):
        result = analyze_payment(
            {"extracted_text": "Thanh toán đơn hàng 2 triệu", "entities": {"amounts": ["2 triệu"]}, "primitives": []},
            {
                "expected_amount": 2_000_000,
                "entered_amount": 3_000_000,
                "expected_account": "1234567890",
                "entered_account": "1234567899",
            },
        )
        self.assertEqual(result["risk_level"], "HIGH")
        self.assertEqual(result["manual_comparison"]["mismatch_count"], 2)


class OCRBatchTests(unittest.TestCase):
    def test_five_images_are_split_without_dropping(self):
        service = OCRService()
        items = [
            {"filename": f"{index}.png", "content": bytes([index]) * 100, "content_type": "image/png"}
            for index in range(5)
        ]
        batches = service._build_batches(items)
        self.assertEqual(sum(len(batch) for batch in batches), 5)
        self.assertTrue(all(len(batch) <= 3 for batch in batches))


if __name__ == "__main__":
    unittest.main()
