"""Chlorophyll-a 与藻华监测 API 路由"""

from fastapi import APIRouter, Query
from data.fetcher_chl import get_current_chl, get_chl_timeseries
from analysis.algal_bloom import (
    classify_bloom_risk,
    analyze_bloom_trend,
    estimate_bloom_area,
    generate_bloom_alerts,
)
from config import LIANYUNGANG_BBOX

router = APIRouter(prefix="/api/chl", tags=["Chlorophyll"])


@router.get("/current")
async def current_chl():
    """获取最新 Chl-a 数据（含藻华风险等级和面积估算）"""
    data = await get_current_chl()

    # 估算藻华面积
    grid = data["grid"]
    area_info = estimate_bloom_area(
        grid["values"],
        LIANYUNGANG_BBOX["lon_min"],
        LIANYUNGANG_BBOX["lat_min"],
        LIANYUNGANG_BBOX["lon_max"],
        LIANYUNGANG_BBOX["lat_max"],
    )

    return {**data, "area": area_info}


@router.get("/timeseries")
async def chl_timeseries(days: int = Query(default=7, ge=1, le=90)):
    """获取 Chl-a 时间序列（含趋势分析）"""
    data = await get_chl_timeseries(days)
    trend = analyze_bloom_trend(data)
    return {
        "timeseries": data,
        "trend_analysis": trend,
    }


@router.get("/alerts")
async def bloom_alerts():
    """获取藻华相关告警"""
    chl_data = await get_current_chl()
    ts_data = await get_chl_timeseries(7)
    trend = analyze_bloom_trend(ts_data)
    alerts = generate_bloom_alerts(chl_data, trend)
    return {
        "alerts": alerts,
        "count": len(alerts),
        "current_risk": {
            "level": chl_data["risk_level"],
            "label": chl_data["risk_label"],
        },
    }


@router.get("/summary")
async def chl_summary():
    """Chl-a 监测摘要（用于仪表盘卡片）"""
    data = await get_current_chl()
    ts_data = await get_chl_timeseries(3)
    trend = analyze_bloom_trend(ts_data)

    return {
        "date": data["date"],
        "mean_chl": data["mean_chl"],
        "max_chl": data["max_chl"],
        "risk_level": data["risk_level"],
        "risk_label": data["risk_label"],
        "bloom_detected": data["bloom_detected"],
        "trend": trend["trend"],
        "trend_message": trend["message"],
        "unit": "mg/m³",
    }
