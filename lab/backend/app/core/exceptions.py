from fastapi import HTTPException, status


class AppException(HTTPException):
    def __init__(self, status_code: int, detail: str, code: str = "APP_ERROR"):
        super().__init__(status_code=status_code, detail={"message": detail, "code": code})


class NotFoundException(AppException):
    def __init__(self, resource: str, identifier: str = ""):
        msg = f"{resource} not found" if not identifier else f"{resource} '{identifier}' not found"
        super().__init__(status.HTTP_404_NOT_FOUND, msg, "NOT_FOUND")


class ConflictException(AppException):
    def __init__(self, detail: str):
        super().__init__(status.HTTP_409_CONFLICT, detail, "CONFLICT")


class UnauthorizedException(AppException):
    def __init__(self, detail: str = "Invalid or missing credentials"):
        super().__init__(status.HTTP_401_UNAUTHORIZED, detail, "UNAUTHORIZED")


class SandboxUnavailableException(AppException):
    def __init__(self, detail: str = "Code execution sandbox is unavailable"):
        super().__init__(status.HTTP_503_SERVICE_UNAVAILABLE, detail, "SANDBOX_UNAVAILABLE")
