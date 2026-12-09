"""HTTP routes for authentication users and their profiles."""

import logging
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Response

from app.shared.security.auth import CurrentUser, create_access_token, verify_password
from app.shared.security.reset_token import create_reset_token, decode_reset_token
from app.shared.email import send_password_reset_email
from app.shared.security.used_token_store import UsedTokenStore
from app.api.dependencies import get_user_service, get_used_token_store
from app.domains.users.application.service import UserService
from app.domains.users.domain.models import (
    AuthenticatedUserResponse,
    ChangePasswordRequest,
    ForgotPasswordRequest,
    Profile,
    ProfileUpdate,
    ResetPasswordRequest,
    UserCreate,
    UserLogin,
    UserResponse,
    UserRole,
    UserUpdate,
)

router = APIRouter()
logger = logging.getLogger(__name__)


UserServiceDependency = Annotated[UserService, Depends(get_user_service)]
UsedTokenStoreDependency = Annotated[UsedTokenStore, Depends(get_used_token_store)]


@router.post("/auth/login")
@router.post("/auth/token", include_in_schema=False)
async def issue_access_token(
    credentials: UserLogin,
    user_service: UserServiceDependency,
) -> dict[str, str]:
    """Authenticate credentials and issue a bearer token."""
    user = user_service.get_user_by_email(credentials.email)
    if (
        user is None
        or not user.is_active
        or not verify_password(credentials.password, user.hashed_password)
    ):
        raise HTTPException(
            status_code=401,
            detail="Invalid email or password.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return {"access_token": create_access_token(user), "token_type": "bearer"}


@router.post("/auth/forgot-password")
async def forgot_password(
    body: ForgotPasswordRequest,
    user_service: UserServiceDependency,
) -> dict[str, str]:
    """Request a password-reset e-mail.

    Always returns 200 regardless of whether the e-mail exists,
    to prevent user enumeration. If the user exists, a signed
    short-lived reset link is sent to their e-mail address.
    """
    user = user_service.get_user_by_email(body.email)
    if user is not None and user.is_active:
        token = create_reset_token(user.id)
        try:
            send_password_reset_email(user.email, token)
        except Exception:
            # Swallow errors to prevent user enumeration (always return 200).
            logger.exception("Password reset email could not be sent")
    return {"message": "If that email address is registered, you will receive a password reset link shortly."}


@router.post("/auth/reset-password")
async def reset_password(
    body: ResetPasswordRequest,
    user_service: UserServiceDependency,
    used_token_store: UsedTokenStoreDependency,
) -> dict[str, str]:
    """Consume a reset token and set a new password.

    Validates the token signature, expiry, and ensures it has
    not already been used. Returns 400 for invalid, expired,
    or already-used tokens.
    """
    payload = decode_reset_token(body.token)
    if payload is None:
        raise HTTPException(
            status_code=400,
            detail="The reset token is invalid or has expired.",
        )

    jti: str | None = payload.get("jti")
    if jti is not None and used_token_store.is_used(jti):
        raise HTTPException(
            status_code=400,
            detail="The reset token has already been used.",
        )

    user_id: str | None = payload.get("sub")
    if not isinstance(user_id, str):
        raise HTTPException(
            status_code=400,
            detail="The reset token is invalid.",
        )

    user = user_service.get_user_by_id(user_id)
    if user is None or not user.is_active:
        raise HTTPException(
            status_code=400,
            detail="The reset token is invalid or has expired.",
        )

    # Invalidate token before updating to prevent replay on failure
    if jti is not None:
        used_token_store.mark_used(jti)

    user_service.update_user(user_id, UserUpdate(password=body.new_password))

    return {"message": "Your password has been reset successfully."}


@router.post("/auth/change-password")
async def change_password(
    body: ChangePasswordRequest,
    current_user: CurrentUser,
    user_service: UserServiceDependency,
) -> dict[str, str]:
    """Change the authenticated user's password.

    Requires a valid session token. Verifies the current password
    before updating. Returns 400 if the current password is wrong.
    """
    if not verify_password(body.current_password, current_user.hashed_password):
        raise HTTPException(
            status_code=400,
            detail="Current password is incorrect.",
        )

    user_service.update_user(current_user.id, UserUpdate(password=body.new_password))

    return {"message": "Your password has been changed successfully."}


@router.get("/auth/me", response_model=AuthenticatedUserResponse)
async def get_authenticated_user(
    current_user: CurrentUser,
    user_service: UserServiceDependency,
) -> AuthenticatedUserResponse:
    """Return the authenticated user's email, role, and linked profile."""
    return AuthenticatedUserResponse(
        email=current_user.email,
        role=current_user.role,
        profile=user_service.get_profile(current_user.id),
    )


@router.get("/profiles/me", response_model=Profile)
async def get_my_profile(
    current_user: CurrentUser,
    user_service: UserServiceDependency,
) -> Profile:
    """Return the profile linked to the authenticated user."""
    return user_service.get_profile(current_user.id)


@router.put("/profiles/me", response_model=Profile)
async def update_my_profile(
    profile_data: ProfileUpdate,
    current_user: CurrentUser,
    user_service: UserServiceDependency,
) -> Profile:
    """Update only the profile linked to the authenticated user."""
    return user_service.update_profile(current_user.id, profile_data)


@router.post("/users", response_model=UserResponse, status_code=201)
async def create_user(
    user_data: UserCreate,
    user_service: UserServiceDependency,
) -> UserResponse:
    """Register a user and optional profile; registrations use the user role."""
    try:
        return user_service.create_user(user_data)
    except ValueError as error:
        raise HTTPException(status_code=409, detail=str(error)) from error


@router.get("/users", response_model=list[UserResponse])
async def list_users(
    current_user: CurrentUser,
    user_service: UserServiceDependency,
) -> list[UserResponse]:
    """List users; administrator access only."""
    if current_user.role != UserRole.ADMIN:
        raise HTTPException(status_code=403, detail="Administrator role required.")
    return user_service.list_users()


@router.get("/users/{user_id}", response_model=UserResponse)
async def get_user(
    user_id: str,
    current_user: CurrentUser,
    user_service: UserServiceDependency,
) -> UserResponse:
    """Get a user by ID; only the user or an administrator may access it."""
    if current_user.id != user_id and current_user.role != UserRole.ADMIN:
        raise HTTPException(status_code=403, detail="Not authorized to access this user.")
    user = user_service.get_user_response_by_id(user_id)
    if user is None:
        raise HTTPException(status_code=404, detail="User not found.")
    return user


@router.put("/users/{user_id}", response_model=UserResponse)
async def update_user(
    user_id: str,
    user_data: UserUpdate,
    current_user: CurrentUser,
    user_service: UserServiceDependency,
) -> UserResponse:
    """Update credentials; role changes are restricted to administrators."""
    if current_user.id != user_id and current_user.role != UserRole.ADMIN:
        raise HTTPException(status_code=403, detail="Not authorized to update this user.")
    if user_data.role is not None and current_user.role != UserRole.ADMIN:
        raise HTTPException(status_code=403, detail="Only administrators may change roles.")
    try:
        user = user_service.update_user(user_id, user_data)
    except ValueError as error:
        raise HTTPException(status_code=409, detail=str(error)) from error
    if user is None:
        raise HTTPException(status_code=404, detail="User not found.")
    return user


@router.delete("/users/{user_id}", status_code=204)
async def delete_user(
    user_id: str,
    current_user: CurrentUser,
    user_service: UserServiceDependency,
) -> Response:
    """Delete a user and linked profile; only self or administrator may do so."""
    if current_user.id != user_id and current_user.role != UserRole.ADMIN:
        raise HTTPException(status_code=403, detail="Not authorized to delete this user.")
    if not user_service.delete_user(user_id):
        raise HTTPException(status_code=404, detail="User not found.")
    return Response(status_code=204)