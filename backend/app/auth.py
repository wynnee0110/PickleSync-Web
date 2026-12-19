import logging
from typing import Optional
import httpx
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pydantic import BaseModel
from app.config import settings
from app.supabase_client import get_supabase_admin_client

logger = logging.getLogger("picklesync.auth")

bearer_scheme = HTTPBearer(auto_error=False)


class AuthenticatedUser(BaseModel):
    id: str
    email: str
    role: str = "player"


def _verify_supabase_token(token: str) -> dict:
    """
    Verifies a Supabase access token against Supabase Auth (/auth/v1/user).
    Works with both HS256 and asymmetric (ES256/RS256) Supabase JWTs and checks revocation.
    """
    supabase_url = settings.SUPABASE_URL.rstrip("/")
    api_key = settings.SUPABASE_KEY or settings.SUPABASE_SERVICE_KEY

    if not supabase_url or not api_key:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Supabase authentication is not configured on the backend.",
        )

    try:
        response = httpx.get(
            f"{supabase_url}/auth/v1/user",
            headers={
                "apikey": api_key,
                "Authorization": f"Bearer {token}",
            },
            timeout=10.0,
        )
    except httpx.RequestError as exc:
        logger.warning(f"Failed to reach Supabase Auth for token verification: {exc}")
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Unable to verify authentication token with Supabase.",
        )

    if response.status_code != 200:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired authentication token.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    return response.json()


def _is_admin_user(user_data: dict) -> bool:
    email = (user_data.get("email") or "").strip().lower()
    user_id = user_data.get("id")
    app_metadata = user_data.get("app_metadata") or {}

    # 1. Tamper-proof Supabase app_metadata role
    if app_metadata.get("role") == "admin":
        return True

    # 2. Explicit backend ADMIN_EMAILS allowlist
    if email and email in settings.admin_email_set:
        return True

    # 3. Database public.profiles role check (via service-role client)
    if user_id:
        admin_client = get_supabase_admin_client()
        if admin_client:
            try:
                res = (
                    admin_client.table("profiles")
                    .select("role")
                    .eq("id", user_id)
                    .limit(1)
                    .execute()
                )
                if res.data and res.data[0].get("role") == "admin":
                    return True
            except Exception as exc:
                logger.debug(f"Profiles table lookup skipped or failed: {exc}")

    return False


def get_current_user(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(bearer_scheme),
) -> AuthenticatedUser:
    if not credentials or credentials.scheme.lower() != "bearer" or not credentials.credentials:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required. Provide a Bearer access token.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    user_data = _verify_supabase_token(credentials.credentials)
    user_id = user_data.get("id")
    email = user_data.get("email") or ""

    if not user_id:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid authentication token payload.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    role = "admin" if _is_admin_user(user_data) else "player"
    return AuthenticatedUser(id=user_id, email=email, role=role)


def require_admin(
    current_user: AuthenticatedUser = Depends(get_current_user),
) -> AuthenticatedUser:
    if current_user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Administrator privileges required.",
        )
    return current_user
