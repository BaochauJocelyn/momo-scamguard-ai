
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.openapi.utils import get_openapi

from app.core.config import settings

from app.api import (
    cases,
    context,
    payment,
    network,
    report,
)

app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    description="MoMo ScamGuard AI Backend API",
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# API Routers
app.include_router(
    cases.router,
    prefix="/api/cases",
    tags=["Cases"],
)

app.include_router(
    context.router,
    prefix="/api/v1",
    tags=["Scam Context"],
)

app.include_router(
    payment.router,
    prefix="/api/v1",
    tags=["Payment Analysis"],
)

app.include_router(
    network.router,
    prefix="/api/v1",
    tags=["Network Analysis"],
)

app.include_router(
    report.router,
    prefix="/api/v1",
    tags=["Reports"],
)


# Custom OpenAPI schema for Swagger file upload
def custom_openapi():
    if app.openapi_schema:
        return app.openapi_schema

    openapi_schema = get_openapi(
        title=app.title,
        version=app.version,
        description=app.description,
        routes=app.routes,
    )

    schemas = openapi_schema.get("components", {}).get("schemas", {})

    for schema in schemas.values():
        properties = schema.get("properties", {})

        for prop in properties.values():
            if (
                prop.get("type") == "array"
                and "contentMediaType" in prop.get("items", {})
            ):
                prop["items"].pop("contentMediaType", None)
                prop["items"]["format"] = "binary"

    app.openapi_schema = openapi_schema
    return app.openapi_schema


app.openapi = custom_openapi


@app.get("/")
async def root():
    return {
        "message": "MoMo ScamGuard AI Backend is running",
        "version": settings.APP_VERSION,
    }


@app.get("/health")
async def health_check():
    return {
        "status": "healthy",
        "app": settings.APP_NAME,
    }
