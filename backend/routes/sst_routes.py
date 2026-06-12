"""SST 海表温度 API 路由"""

from fastapi import APIRouter, Query
from data.fetcher_sst import get_current_sst, get_sst_timeseries
from analysis.anomaly import detect_sst_anomaly
from datetime import datetime

router = APIRouter(prefix="/api/sst", tags=["SST"])


@router.get("/current")
async def current_sst():
    """获取最新 SST 数据（含网格和养殖区点位）"""
    data = await get_current_sst()
    current_month = datetime.utcnow().month
    anomaly = detect_sst_anomaly(data["mean_sst"], current_month)
    return {**data, "anomaly": anomaly}


@router.get("/timeseries")
async def sst_timeseries(days: int = Query(default=7, ge=1, le=90)):
    """获取 SST 时间序列"""
    return await get_sst_timeseries(days)


@router.get("/climatology")
async def sst_climatology():
    """获取 SST 月气候态参考值"""
    from analysis.anomaly import SST_CLIMATOLOGY
    return {
        "monthly_climatology": [
            {"month": m, "sst": sst} for m, sst in SST_CLIMATOLOGY.items()
        ],
        "unit": "°C",
    }
