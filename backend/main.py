"""
海洋雷达监测系统 — FastAPI 后端入口
连云港海域 SST / SSS / Chl-a 监测 + 藻华预警
"""

import asyncio
import sys
import os

# 确保 backend 目录在 Python path 中
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager

from routes.sst_routes import router as sst_router
from routes.sss_routes import router as sss_router
from routes.chl_routes import router as chl_router
from config import UPDATE_CONFIG, AQUACULTURE_SITES, LIANYUNGANG_BBOX


@asynccontextmanager
async def lifespan(app: FastAPI):
    """应用生命周期管理"""
    try:
        print("[Marine Radar] 海洋雷达监测系统启动中...")
        print(f"   监测海域: {LIANYUNGANG_BBOX['lat_min']}N - {LIANYUNGANG_BBOX['lat_max']}N, "
              f"{LIANYUNGANG_BBOX['lon_min']}E - {LIANYUNGANG_BBOX['lon_max']}E")
        print(f"   养殖区点位: {len(AQUACULTURE_SITES)} 个")
        print(f"   数据更新间隔: {UPDATE_CONFIG['check_interval_minutes']} 分钟")
    except UnicodeEncodeError:
        print("[Marine Radar] System starting...")
    yield
    try:
        print("[Marine Radar] 海洋雷达监测系统关闭。")
    except UnicodeEncodeError:
        print("[Marine Radar] System shutting down.")


app = FastAPI(
    title="海洋雷达监测系统",
    description="连云港海域 SST/SSS/Chl-a 监测与藻华预警平台",
    version="1.0.0",
    lifespan=lifespan,
)

# CORS — 允许 Electron 前端访问
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# 注册路由
app.include_router(sst_router)
app.include_router(sss_router)
app.include_router(chl_router)


@app.get("/api/health")
async def health_check():
    """健康检查"""
    return {"status": "ok", "service": "marine-radar-backend"}


@app.get("/api/summary")
async def dashboard_summary():
    """仪表盘总览数据"""
    from data.fetcher_sst import get_current_sst
    from data.fetcher_sss import get_current_sss
    from data.fetcher_chl import get_current_chl
    from analysis.algal_bloom import classify_bloom_risk, analyze_bloom_trend, generate_bloom_alerts
    from data.fetcher_chl import get_chl_timeseries
    from analysis.anomaly import detect_sst_anomaly, detect_sss_anomaly
    from datetime import datetime

    sst_data, sss_data, chl_data = await asyncio.gather(
        get_current_sst(),
        get_current_sss(),
        get_current_chl(),
    )

    current_month = datetime.utcnow().month

    # 异常检测
    sst_anomaly = detect_sst_anomaly(sst_data["mean_sst"], current_month)
    sss_anomaly = detect_sss_anomaly(sss_data["mean_sss"], current_month)

    # 藻华趋势
    chl_ts = await get_chl_timeseries(7)
    trend = analyze_bloom_trend(chl_ts)
    alerts = generate_bloom_alerts(chl_data, trend)

    return {
        "sst": {
            "value": sst_data["mean_sst"],
            "min": sst_data["min_sst"],
            "max": sst_data["max_sst"],
            "unit": "°C",
            "anomaly": sst_anomaly,
            "sites": sst_data["sites"],
        },
        "sss": {
            "value": sss_data["mean_sss"],
            "min": sss_data["min_sss"],
            "max": sss_data["max_sss"],
            "unit": "psu",
            "anomaly": sss_anomaly,
            "sites": sss_data["sites"],
        },
        "chl": {
            "value": chl_data["mean_chl"],
            "max": chl_data["max_chl"],
            "unit": "mg/m³",
            "risk_level": chl_data["risk_level"],
            "risk_label": chl_data["risk_label"],
            "bloom_detected": chl_data["bloom_detected"],
            "trend": trend,
        },
        "alerts": alerts,
        "alert_count": len(alerts),
        "monitoring_area": LIANYUNGANG_BBOX,
        "update_time": datetime.utcnow().isoformat(),
    }


@app.get("/api/aquaculture-sites")
async def get_aquaculture_sites():
    """获取养殖区监测点位信息"""
    return {
        "sites": AQUACULTURE_SITES,
        "center": {"lon": 120.5, "lat": 35.0},
        "bbox": LIANYUNGANG_BBOX,
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="127.0.0.1", port=8000, log_level="info")
