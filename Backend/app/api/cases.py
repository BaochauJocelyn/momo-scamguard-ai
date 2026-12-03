import uuid
from io import BytesIO
from typing import List

from fastapi import APIRouter, UploadFile, File, Form, HTTPException
from PIL import Image, UnidentifiedImageError

from app.services.ocr_service import ocr_service
from app.services.groq_client import GroqAPIError
from app.storage.memory import cases_db
from app.models.schemas import UploadResponse

router = APIRouter()
MAX_FILE_SIZE = 10 * 1024 * 1024
MAX_TOTAL_SIZE = 30 * 1024 * 1024
MAX_IMAGES = 5
ALLOWED_TYPES = {"image/jpeg", "image/png", "image/webp"}


@router.post("/upload", response_model=UploadResponse)
async def upload_images(files: List[UploadFile] = File(...), text: str = Form(default="")):
    if not files:
        raise HTTPException(status_code=400, detail="Vui lòng tải lên ít nhất một ảnh.")
    if len(files) > MAX_IMAGES:
        raise HTTPException(status_code=400, detail=f"Chỉ được tải lên tối đa {MAX_IMAGES} ảnh.")

    images = []
    total_size = 0
    for file in files:
        if file.content_type not in ALLOWED_TYPES:
            raise HTTPException(status_code=415, detail=f"Chỉ hỗ trợ JPG, PNG hoặc WEBP: {file.filename}")
        image_bytes = await file.read()
        if not image_bytes:
            raise HTTPException(status_code=400, detail=f"Ảnh rỗng: {file.filename}")
        if len(image_bytes) > MAX_FILE_SIZE:
            raise HTTPException(status_code=413, detail=f"Mỗi ảnh không được vượt quá 10 MB: {file.filename}")
        total_size += len(image_bytes)
        if total_size > MAX_TOTAL_SIZE:
            raise HTTPException(status_code=413, detail="Tổng dung lượng ảnh không được vượt quá 30 MB.")
        try:
            image = Image.open(BytesIO(image_bytes))
            actual_format = image.format
            width, height = image.size
            if width * height > 40_000_000:
                raise HTTPException(status_code=413, detail=f"Kích thước điểm ảnh quá lớn: {file.filename}")
            image.verify()
            if actual_format not in {"JPEG", "PNG", "WEBP"}:
                raise HTTPException(status_code=415, detail=f"Định dạng ảnh không hợp lệ: {file.filename}")
        except (UnidentifiedImageError, OSError, Image.DecompressionBombError):
            raise HTTPException(status_code=400, detail=f"Tệp không phải ảnh hợp lệ: {file.filename}")
        detected_content_type = {"JPEG": "image/jpeg", "PNG": "image/png", "WEBP": "image/webp"}[actual_format]
        images.append({
            "filename": file.filename or "unknown.png",
            "content": image_bytes,
            "content_type": detected_content_type,
        })

    try:
        ocr_result = ocr_service.extract_text(images, text=text)
    except GroqAPIError as exc:
        raise HTTPException(status_code=exc.status_code or 502, detail=str(exc)) from exc
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except RuntimeError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc

    if not ocr_result.get("success"):
        raise HTTPException(status_code=502, detail="Không thể xử lý ảnh bằng Vision AI.")

    case_id = f"CASE_{uuid.uuid4().hex[:8].upper()}"
    filenames = [image["filename"] for image in images]
    extracted_text = ocr_result["text"]
    analysis = ocr_result["analysis"]

    ocr_data = {
        "success": True,
        "text": extracted_text,
        "language": ocr_result["language"],
        "confidence": ocr_result["confidence"],
        "total_lines": ocr_result["total_lines"],
        "image_count": len(images),
        "filenames": filenames,
    }
    context_data = {
        "success": True,
        "case_id": case_id,
        "extracted_text": extracted_text,
        **analysis,
    }

    cases_db[case_id] = {
        "description": text,
        "uploaded_file": filenames[0],
        "uploaded_files": filenames,
        "ocr_analysis": ocr_data,
        "context_analysis": context_data,
        "payment_analysis": None,
        "network_analysis": None,
        "final_assessment": None,
    }

    return UploadResponse(
        case_id=case_id,
        status="vision_completed",
        filename=filenames[0],
        filenames=filenames,
        image_count=len(filenames),
        extracted_text=extracted_text,
        language=ocr_result["language"],
        confidence=ocr_result["confidence"],
        total_lines=ocr_result["total_lines"],
        message=f"Đã xử lý {len(filenames)} ảnh bằng OCR và Vision AI.",
    )
