from typing import Annotated

from fastapi import APIRouter, Query

from app.api.deps import CurrentUser, DbSession
from app.schemas.analytics import (
    BreakdownParams,
    BreakdownResponse,
    DateRange,
    IncomeExpenseResponse,
    SeriesParams,
    SummaryResponse,
    TrendsResponse,
)
from app.services.analytics_service import AnalyticsService

router = APIRouter(prefix="/analytics", tags=["analytics"])


@router.get("/summary", response_model=SummaryResponse)
def get_summary(params: Annotated[DateRange, Query()], db: DbSession, user: CurrentUser):
    return AnalyticsService(db, user.id).summary(params)


@router.get("/category-breakdown", response_model=BreakdownResponse)
def get_category_breakdown(
    params: Annotated[BreakdownParams, Query()], db: DbSession, user: CurrentUser
):
    return AnalyticsService(db, user.id).category_breakdown(params)


@router.get("/income-expense", response_model=IncomeExpenseResponse)
def get_income_expense(params: Annotated[SeriesParams, Query()], db: DbSession, user: CurrentUser):
    return AnalyticsService(db, user.id).income_expense(params)


@router.get("/trends", response_model=TrendsResponse)
def get_trends(params: Annotated[SeriesParams, Query()], db: DbSession, user: CurrentUser):
    return AnalyticsService(db, user.id).trends(params)
