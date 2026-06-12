"""SSS 海表盐度 API 路由"""

from fastapi import APIRouter, Query
from data.fetcher_sss import get_current_sss, get_sss_timeseries
from analysis.anomaly import detect_sss_anomaly
from datetime import datetime

router = APIRouter(prefix="/api/sss", tags=["SSS"])


@router.get("/current")
async def current_sss():
    """获取最新 SSS 数据"""
    data = await get_current_sss()
    current_month = datetime.utcnow().month
    anomaly = detect_sss_anomaly(data["mean_sss"], current_month)
    return {**data, "anomaly": anomaly}


@router.get("/timeseries")
async def sss_timeseries(days: int = Query(default=7, ge=1, le=90)):
    """获取 SSS 时间序列"""
    return await get_sss_timeseries(days)


@router.get("/climatology")
async def sss_climatology():
    """获取 SSS 月气候态参考值"""
    from analysis.anomaly import SSS_CLIMATOLOGY
    return {
        "monthly_climatology": [
            {"month": m, "sss": sss} for m, sss in SSS_CLIMATOLOGY.items()
        ],
        "unit": "psu",
    }
