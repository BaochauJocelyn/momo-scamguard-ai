
import uuid
from io import BytesIO
from typing import List

from fastapi import (
    APIRouter,
    UploadFile,
    File,
    Form,
    HTTPException
)
from PIL import Image, UnidentifiedImageError

from app.services.ocr_service import ocr_service
from app.storage.memory import cases_db
from app.models.schemas import UploadResponse


router = APIRouter()

MAX_FILE_SIZE = 10 * 1024 * 1024
MAX_IMAGES = 5

ALLOWED_TYPES = {
    "image/jpeg",
    "image/png"
}


@router.post("/upload", response_model=UploadResponse)
async def upload_images(
    files: List[UploadFile] = File(...),
    text: str = Form(default="")
):

    # 1. Validate image count
    if not files:
        raise HTTPException(
            status_code=400,
            detail="Please upload at least one image."
        )

    if len(files) > MAX_IMAGES:
        raise HTTPException(
            status_code=400,
            detail=f"Maximum {MAX_IMAGES} images are allowed."
        )

    images = []

    # 2. Validate uploaded images
    for file in files:

        if file.content_type not in ALLOWED_TYPES:
            raise HTTPException(
                status_code=415,
                detail=(
                    "Only JPG and PNG images are supported: "
                    f"{file.filename}"
                )
            )

        image_bytes = await file.read()

        if not image_bytes:
            raise HTTPException(
                status_code=400,
                detail=f"Uploaded image is empty: {file.filename}"
            )

        if len(image_bytes) > MAX_FILE_SIZE:
            raise HTTPException(
                status_code=413,
                detail=f"Image must not exceed 10 MB: {file.filename}"
            )

        try:
            image = Image.open(BytesIO(image_bytes))
            image.verify()

            if image.format not in {"JPEG", "PNG"}:
                raise HTTPException(
                    status_code=415,
                    detail=f"Invalid image format: {file.filename}"
                )

        except (UnidentifiedImageError, OSError):
            raise HTTPException(
                status_code=400,
                detail=f"Invalid image file: {file.filename}"
            )

        images.append({
            "filename": file.filename or "unknown.png",
            "content": image_bytes,
            "content_type": file.content_type
        })

    # 3. Send images and supplementary text to OCR service
    try:
        ocr_result = ocr_service.extract_text(
            images,
            text=text
        )

    except ValueError as e:
        raise HTTPException(
            status_code=400,
            detail=str(e)
        )

    except RuntimeError as e:
        raise HTTPException(
            status_code=502,
            detail=str(e)
        )

    if not ocr_result["success"]:
        raise HTTPException(
            status_code=502,
            detail="OCR processing failed."
        )

    # 4. Generate case ID
    case_id = f"CASE_{uuid.uuid4().hex[:8].upper()}"

    filenames = [
        image["filename"] for image in images
    ]

    # 5. Save OCR result
    ocr_data = {
        "success": True,
        "text": ocr_result["text"],
        "language": ocr_result["language"],
        "confidence": ocr_result["confidence"],
        "total_lines": ocr_result["total_lines"],
        "image_count": ocr_result["image_count"],
        "filenames": ocr_result["filenames"]
    }

    # 6. Save Qwen result
    context_data = ocr_result["analysis"]

    # 7. Save complete case
    cases_db[case_id] = {
        "description": text,
        "uploaded_file": filenames[0],
        "uploaded_files": filenames,
        "ocr_analysis": ocr_data,
        "context_analysis": {
            "success": True,
            "case_id": case_id,
            "extracted_text": ocr_data["text"],
            **context_data
        },
        "payment_analysis": None,
        "network_analysis": None,
        "final_assessment": None
    }

    # 8. Return response
    return UploadResponse(
        case_id=case_id,
        status="ocr_completed",
        filename=filenames[0],
        filenames=filenames,
        image_count=len(filenames),
        extracted_text=ocr_data["text"],
        language=ocr_data["language"],
        confidence=ocr_data["confidence"],
        total_lines=ocr_data["total_lines"],
        message=(
            f"{len(filenames)} image(s) processed successfully "
            "with OCR and Qwen."
        )
    )
