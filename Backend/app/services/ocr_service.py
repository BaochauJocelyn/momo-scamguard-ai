
import requests

from app.core.config import settings


class OCRService:

    MAX_IMAGES = 5
    MAX_FILE_SIZE = 10 * 1024 * 1024

    ALLOWED_TYPES = {
        "image/jpeg",
        "image/png"
    }

    def extract_text(
        self,
        images: list[dict],
        text: str = ""
    ) -> dict:
        """
        Send multiple images and supplementary text
        to Kaggle API for OCR + Qwen analysis.
        """

        if not images:
            return {
                "success": False,
                "error": "No images provided."
            }

        if len(images) > self.MAX_IMAGES:
            raise ValueError(
                f"Maximum {self.MAX_IMAGES} images are allowed."
            )

        if not settings.QWEN_API_URL:
            raise RuntimeError(
                "QWEN_API_URL is not configured."
            )

        if not settings.QWEN_API_KEY:
            raise RuntimeError(
                "QWEN_API_KEY is not configured."
            )

        headers = {
            "x-api-key": settings.QWEN_API_KEY,
            "ngrok-skip-browser-warning": "true"
        }

        files = []

        for image in images:

            filename = image.get(
                "filename",
                "upload.png"
            )

            image_bytes = image.get("content")

            content_type = image.get(
                "content_type",
                "image/png"
            )

            if not image_bytes:
                raise ValueError(
                    f"Image data is empty: {filename}"
                )

            if content_type not in self.ALLOWED_TYPES:
                raise ValueError(
                    f"Unsupported image type: {filename}"
                )

            if len(image_bytes) > self.MAX_FILE_SIZE:
                raise ValueError(
                    f"Image exceeds 10 MB: {filename}"
                )

            files.append(
                (
                    "files",
                    (
                        filename,
                        image_bytes,
                        content_type
                    )
                )
            )

        # Send supplementary conversation text.
        form_data = {
            "text": text
        }

        try:

            response = requests.post(
                settings.QWEN_API_URL,
                headers=headers,
                files=files,
                data=form_data,
                timeout=settings.QWEN_TIMEOUT_SECONDS
            )

            response.raise_for_status()

            result = response.json()

            required_keys = {
                "success",
                "extracted_text",
                "risk_level",
                "summary",
                "primitives",
                "entities",
                "evidence"
            }

            if not isinstance(result, dict):
                raise ValueError(
                    "Kaggle API response must be a JSON object."
                )

            if not required_keys.issubset(result.keys()):
                raise ValueError(
                    "Kaggle API response is missing required fields."
                )

            if not result["success"]:
                raise ValueError(
                    "Kaggle OCR or Qwen processing failed."
                )

            return {
                "success": True,

                "text": result["extracted_text"],

                "language": result.get(
                    "language",
                    "vi"
                ),

                "confidence": result.get(
                    "confidence"
                ),

                "total_lines": result.get(
                    "total_lines",
                    0
                ),

                "image_count": result.get(
                    "image_count",
                    len(images)
                ),

                "filenames": result.get(
                    "filenames",
                    [
                        image.get(
                            "filename",
                            "upload.png"
                        )
                        for image in images
                    ]
                ),

                "analysis": {
                    "risk_level": result["risk_level"],
                    "summary": result["summary"],
                    "primitives": result["primitives"],
                    "entities": result["entities"],
                    "evidence": result["evidence"]
                }
            }

        except requests.exceptions.Timeout as e:
            raise RuntimeError(
                "Kaggle AI API request timed out."
            ) from e

        except requests.exceptions.HTTPError as e:
            raise RuntimeError(
                f"Kaggle API returned HTTP "
                f"{e.response.status_code}."
            ) from e

        except requests.exceptions.RequestException as e:
            raise RuntimeError(
                f"Cannot connect to Kaggle AI API: {str(e)}"
            ) from e

        except ValueError as e:
            raise RuntimeError(
                f"Invalid Kaggle API response: {str(e)}"
            ) from e


ocr_service = OCRService()
