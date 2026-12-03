import io
import unittest
from unittest.mock import patch

from fastapi.testclient import TestClient
from PIL import Image

from app.main import app
from app.storage.memory import cases_db


class ApiPipelineTests(unittest.TestCase):
    def setUp(self):
        self.client = TestClient(app)
        cases_db.clear()

    def tearDown(self):
        cases_db.clear()

    @staticmethod
    def make_png():
        buffer = io.BytesIO()
        Image.new("RGB", (16, 16), color="white").save(buffer, format="PNG")
        return buffer.getvalue()

    @patch("app.api.cases.ocr_service.extract_text")
    def test_upload_context_payment_network_report_pipeline(self, mock_vision):
        mock_vision.return_value = {
            "success": True,
            "text": "Tôi là nhân viên hỗ trợ. Vui lòng chuyển 2 triệu vào tài khoản 1234567890.",
            "language": "vi",
            "confidence": None,
            "total_lines": 1,
            "image_count": 1,
            "filenames": ["chat.png"],
            "analysis": {
                "risk_level": "MEDIUM",
                "summary": "Có yêu cầu chuyển tiền và thông tin tài khoản cần xác minh.",
                "primitives": [{
                    "name": "Suspicious Payment Request",
                    "description": "Yêu cầu chuyển 2 triệu vào tài khoản trong hội thoại.",
                    "severity": "MEDIUM",
                }],
                "entities": {
                    "phone_numbers": [],
                    "bank_accounts": ["1234567890"],
                    "urls": [],
                    "amounts": ["2 triệu"],
                },
                "evidence": [{
                    "text": "chuyển 2 triệu vào tài khoản 1234567890",
                    "reason": "Có yêu cầu thanh toán cần xác minh.",
                }],
            },
        }

        upload = self.client.post(
            "/api/cases/upload",
            files=[("files", ("chat.png", self.make_png(), "image/png"))],
            data={"text": ""},
        )
        self.assertEqual(upload.status_code, 200, upload.text)
        uploaded = upload.json()
        self.assertEqual(uploaded["image_count"], 1)
        self.assertIsNone(uploaded["confidence"])
        case_id = uploaded["case_id"]

        context = self.client.post(f"/api/v1/cases/{case_id}/context")
        self.assertEqual(context.status_code, 200, context.text)
        self.assertEqual(context.json()["risk_level"], "MEDIUM")

        payment = self.client.post(
            f"/api/v1/cases/{case_id}/payment",
            json={
                "expected_amount": "2.000.000",
                "entered_amount": "3.000.000",
                "expected_account": "1234567890",
                "entered_account": "1234567890",
                "expected_recipient_name": "Nguyen Van A",
                "entered_recipient_name": "Nguyen Van A",
            },
        )
        self.assertEqual(payment.status_code, 200, payment.text)
        self.assertEqual(payment.json()["data"]["manual_comparison"]["mismatch_count"], 1)

        network = self.client.post(f"/api/v1/cases/{case_id}/network")
        self.assertEqual(network.status_code, 200, network.text)
        self.assertEqual(network.json()["data"]["entity_status"], "AVAILABLE")

        report = self.client.get(f"/api/v1/cases/{case_id}/report")
        self.assertEqual(report.status_code, 200, report.text)
        self.assertEqual(report.json()["final_assessment"]["risk_level"], "HIGH")
        self.assertIn("xác minh độc lập", report.json()["final_assessment"]["summary"])
        mock_vision.assert_called_once()


if __name__ == "__main__":
    unittest.main()
