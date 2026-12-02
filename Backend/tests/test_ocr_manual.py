from pathlib import Path

from app.services.ocr_service import ocr_service


image_path = Path("tests/sample_chat.png")

image_bytes = image_path.read_bytes()

result = ocr_service.extract_text(image_bytes)

print("OCR RESULT:")
print(result)