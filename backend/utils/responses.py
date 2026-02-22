from typing import Any, Optional, Dict
from fastapi.responses import JSONResponse

def success_response(data: Any = None, message: str = "Success", status_code: int = 200) -> JSONResponse:
    """
    Standardized success response.
    """
    content = {
        "status": "success",
        "message": message,
        "data": data
    }
    return JSONResponse(content=content, status_code=status_code)

def error_response(message: str = "An error occurred", error_code: Optional[str] = None, data: Any = None, status_code: int = 400) -> JSONResponse:
    """
    Standardized error response.
    """
    content = {
        "status": "error",
        "message": message,
        "error_code": error_code,
        "data": data
    }
    return JSONResponse(content=content, status_code=status_code)

def paginated_response(data: list, total: int, page: int, limit: int, message: str = "Success") -> JSONResponse:
    """
    Standardized paginated response.
    """
    content = {
        "status": "success",
        "message": message,
        "data": {
            "items": data,
            "pagination": {
                "total": total,
                "page": page,
                "limit": limit,
                "total_pages": (total + limit - 1) // limit
            }
        }
    }
    return JSONResponse(content=content, status_code=200)
