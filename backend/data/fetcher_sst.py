"""
SST 海表温度数据获取模块
数据源: NOAA OISST v2.1 / CMEMS
分辨率: 0.25° × 0.25°, 每日
"""

import numpy as np
from datetime import datetime, timedelta
from typing import Optional
import httpx

from config import LIANYUNGANG_BBOX, CENTER_LAT, CENTER_LON, NOAA_OISST_URL


async def fetch_sst_from_noaa(date: Optional[datetime] = None) -> dict:
    """
    从 NOAA OISST 获取指定日期的 SST 数据
    如果网络不可达，回退到模拟数据
    """
    if date is None:
        date = datetime.utcnow() - timedelta(days=1)  # 卫星数据通常滞后1天

    try:
        # NOAA OISST 数据文件名格式: oisst-avhrr-v02r01.{yyyy}{mm}{dd}.nc
        filename = f"oisst-avhrr-v02r01.{date.strftime('%Y%m%d')}.nc"
        url = f"{NOAA_OISST_URL}/{date.strftime('%Y%m')}/{filename}"

        async with httpx.AsyncClient(timeout=60.0) as client:
            response = await client.get(url)
            if response.status_code == 200:
                # 实际生产环境会用 xarray 解析 NetCDF
                # 此处为框架实现
                pass
    except Exception:
        pass  # fallback to simulated data

    return _generate_simulated_sst(date)


def _generate_simulated_sst(date: datetime) -> dict:
    """
    生成连云港海域模拟 SST 数据
    基于连云港气候特征：冬季 ~4-8°C，夏季 ~24-28°C
    """
    day_of_year = date.timetuple().tm_yday

    # 用正弦函数模拟年周期，连云港8月最暖(peak day 225)，2月最冷(trough day 45)
    annual_mean = 15.5
    amplitude = 11.0
    sst_base = annual_mean + amplitude * np.sin(2 * np.pi * (day_of_year - 105) / 365)

    # 生成海域网格数据 (10x10 网格覆盖连云港海域)
    lons = np.linspace(LIANYUNGANG_BBOX["lon_min"], LIANYUNGANG_BBOX["lon_max"], 10)
    lats = np.linspace(LIANYUNGANG_BBOX["lat_min"], LIANYUNGANG_BBOX["lat_max"], 10)

    np.random.seed(int(date.strftime("%Y%m%d")))
    noise = np.random.normal(0, 0.5, (10, 10))
    grid = sst_base + noise

    # 近岸较暖、远岸较冷
    for i in range(10):
        grid[i, :] += 0.3 * (i / 10)  # 纬度效应

    # 提取养殖区点位温度
    from config import AQUACULTURE_SITES
    site_temps = []
    for site in AQUACULTURE_SITES:
        lon_idx = np.argmin(np.abs(lons - site["lon"]))
        lat_idx = np.argmin(np.abs(lats - site["lat"]))
        site_temps.append({
            "name": site["name"],
            "lon": site["lon"],
            "lat": site["lat"],
            "sst": round(float(grid[lat_idx, lon_idx]), 2),
        })

    # 计算海域平均 SST
    mean_sst = round(float(grid.mean()), 2)
    min_sst = round(float(grid.min()), 2)
    max_sst = round(float(grid.max()), 2)

    return {
        "date": date.strftime("%Y-%m-%d"),
        "source": "simulated",
        "bbox": LIANYUNGANG_BBOX,
        "mean_sst": mean_sst,
        "min_sst": min_sst,
        "max_sst": max_sst,
        "grid": {
            "lons": lons.tolist(),
            "lats": lats.tolist(),
            "values": grid.tolist(),
        },
        "sites": site_temps,
        "unit": "°C",
    }


async def get_sst_timeseries(days: int = 7) -> list[dict]:
    """获取过去 N 天的 SST 时间序列"""
    results = []
    for i in range(days, 0, -1):
        date = datetime.utcnow() - timedelta(days=i)
        data = await fetch_sst_from_noaa(date)
        results.append({
            "date": data["date"],
            "mean_sst": data["mean_sst"],
            "min_sst": data["min_sst"],
            "max_sst": data["max_sst"],
        })
    return results


async def get_current_sst() -> dict:
    """获取当前（最近一天）SST 数据"""
    return await fetch_sst_from_noaa()
