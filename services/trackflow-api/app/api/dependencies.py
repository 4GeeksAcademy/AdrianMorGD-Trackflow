"""Shared FastAPI dependencies for resolving composed application services."""

from fastapi import Request

from app.domains.incidents.application.service import IncidentService
from app.domains.suppliers.application.service import SupplierService
from app.domains.users.application.service import UserService
from app.shared.security.used_token_store import UsedTokenStore


def get_incident_service(request: Request) -> IncidentService:
    """Resolve incident use cases from the composed FastAPI application."""
    return request.app.state.incident_service


def get_supplier_service(request: Request) -> SupplierService:
    """Resolve supplier use cases from the composed FastAPI application."""
    return request.app.state.supplier_service


def get_user_service(request: Request) -> UserService:
    """Resolve user use cases from the composed FastAPI application."""
    return request.app.state.user_service


def get_used_token_store(request: Request) -> UsedTokenStore:
    """Resolve the used-token store from the composed FastAPI application."""
    return request.app.state.used_token_store