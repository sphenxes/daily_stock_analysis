# -*- coding: utf-8 -*-
"""
===================================
Health check API
===================================

Responsibilities:
1. Provides the /api/v1/health health check endpoint
2. Used by load balancers and monitoring systems
"""

from datetime import datetime

from fastapi import APIRouter

from api.v1.schemas.common import HealthResponse

router = APIRouter()


@router.get("/health", response_model=HealthResponse)
async def health_check() -> HealthResponse:
    """
    Health check API
    
    Used by load balancers or monitoring systems to check service status
    
    Returns:
        HealthResponse: Includes service status and timestamp
    """
    return HealthResponse(
        status="ok",
        timestamp=datetime.now().isoformat()
    )
