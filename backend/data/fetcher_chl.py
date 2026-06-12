"""
Chlorophyll-a 浓度数据获取模块
数据源: CMEMS Ocean Colour / NASA OceanColor (MODIS-Aqua/VIIRS)
分辨率: ~4km, 每日/周复合
用于藻华（赤潮/绿潮）监测
"""

import numpy as np
from datetime import datetime, timedelta
from typing import Optional

from config import LIANYUNGANG_BBOX


async def fetch_chl_from_nasa(date: Optional[datetime] = None) -> dict:
    """
    从 NASA OceanColor 获取 Chl-a 数据
    若不可达则使用模拟数据
    """
    if date is None:
        date = datetime.utcnow() - timedelta(days=2)  # 卫星处理通常滞后2-3天

    # TODO: 集成 NASA OceanColor API
    # https://oceandata.sci.gsfc.nasa.gov/api/file_search/
    # 需要申请 app key

    return _generate_simulated_chl(date)


def _generate_simulated_chl(date: datetime) -> dict:
    """
    生成连云港海域模拟 Chl-a 数据
    连云港海域夏季藻华高发（6-8月），Chl-a 可达 10-50+ mg/m³
    冬季较低 (~1-3 mg/m³)
    受苏北浅滩绿潮（浒苔）影响显著
    """
    day_of_year = date.timetuple().tm_yday

    # 基础浓度 + 夏季高峰
    chl_base = 3.0
    # 藻华季节 (5月-9月, day 120-270)
    if 120 <= day_of_year <= 270:
        seasonal_boost = 15.0 * np.exp(-0.5 * ((day_of_year - 195) / 40) ** 2)
    else:
        seasonal_boost = 0

    # 随机藻华事件（约20%概率在夏季出现局部藻华）
    np.random.seed(int(date.strftime("%Y%m%d")))
    bloom_event = np.random.random() < 0.2 and seasonal_boost > 0

    lons = np.linspace(LIANYUNGANG_BBOX["lon_min"], LIANYUNGANG_BBOX["lon_max"], 12)
    lats = np.linspace(LIANYUNGANG_BBOX["lat_min"], LIANYUNGANG_BBOX["lat_max"], 12)

    noise = np.random.lognormal(0, 0.5, (12, 12))
    grid = (chl_base + seasonal_boost) * noise

    # 模拟局部藻华斑块
    if bloom_event:
        bloom_lat_idx = np.random.randint(2, 10)
        bloom_lon_idx = np.random.randint(2, 10)
        for di in range(-2, 3):
            for dj in range(-2, 3):
                if 0 <= bloom_lat_idx + di < 12 and 0 <= bloom_lon_idx + dj < 12:
                    dist = np.sqrt(di**2 + dj**2)
                    grid[bloom_lat_idx + di, bloom_lon_idx + dj] *= np.exp(-dist) * 8

    from config import AQUACULTURE_SITES
    site_values = []
    for site in AQUACULTURE_SITES:
        lon_idx = np.argmin(np.abs(lons - site["lon"]))
        lat_idx = np.argmin(np.abs(lats - site["lat"]))
        site_values.append({
            "name": site["name"],
            "lon": site["lon"],
            "lat": site["lat"],
            "chl": round(float(grid[lat_idx, lon_idx]), 2),
        })

    mean_chl = round(float(grid.mean()), 2)
    max_chl = round(float(grid.max()), 2)

    # 藻华风险等级
    from analysis.algal_bloom import classify_bloom_risk
    risk_level, risk_label = classify_bloom_risk(mean_chl, max_chl)

    return {
        "date": date.strftime("%Y-%m-%d"),
        "source": "simulated",
        "bbox": LIANYUNGANG_BBOX,
        "mean_chl": mean_chl,
        "max_chl": max_chl,
        "grid": {
            "lons": lons.tolist(),
            "lats": lats.tolist(),
            "values": grid.tolist(),
        },
        "sites": site_values,
        "risk_level": risk_level,
        "risk_label": risk_label,
        "bloom_detected": risk_level >= 2,
        "unit": "mg/m³",
    }


async def get_chl_timeseries(days: int = 7) -> list[dict]:
    """获取过去 N 天的 Chl-a 时间序列"""
    results = []
    for i in range(days, 0, -1):
        date = datetime.utcnow() - timedelta(days=i)
        data = await fetch_chl_from_nasa(date)
        results.append({
            "date": data["date"],
            "mean_chl": data["mean_chl"],
            "max_chl": data["max_chl"],
            "risk_level": data["risk_level"],
            "risk_label": data["risk_label"],
            "bloom_detected": data["bloom_detected"],
        })
    return results


async def get_current_chl() -> dict:
    """获取当前 Chl-a 数据"""
    return await fetch_chl_from_nasa()
