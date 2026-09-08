from typing import Any

from fastapi import HTTPException, status


def http_error(
    *,
    status_code: int,
    detail: str,
    code: str,
) -> HTTPException:
    return HTTPException(
        status_code=status_code,
        detail={"detail": detail, "code": code},
    )


def conflict(detail: str, code: str) -> HTTPException:
    return http_error(status_code=status.HTTP_409_CONFLICT, detail=detail, code=code)


def forbidden(detail: str, code: str) -> HTTPException:
    return http_error(status_code=status.HTTP_403_FORBIDDEN, detail=detail, code=code)


def unauthorized(detail: str, code: str) -> HTTPException:
    return http_error(status_code=status.HTTP_401_UNAUTHORIZED, detail=detail, code=code)
