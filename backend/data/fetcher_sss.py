"""
SSS 海表盐度数据获取模块
数据源: CMEMS / SMOS-BEC
分辨率: 0.25° × 0.25°, 每日
"""

import numpy as np
from datetime import datetime, timedelta
from typing import Optional

from config import LIANYUNGANG_BBOX, CENTER_LAT, CENTER_LON


async def fetch_sss_from_cmems(date: Optional[datetime] = None) -> dict:
    """
    从 CMEMS 获取海表盐度数据
    若不可达则使用模拟数据
    """
    if date is None:
        date = datetime.utcnow() - timedelta(days=1)

    # TODO: 集成 copernicusmarine 库
    # from copernicusmarine import subset
    # dataset = subset(
    #     dataset_id="cmems_mod_glo_phy_my_0.083_P1D-m",
    #     variables=["so"],
    #     minimum_longitude=LIANYUNGANG_BBOX["lon_min"],
    #     maximum_longitude=LIANYUNGANG_BBOX["lon_max"],
    #     minimum_latitude=LIANYUNGANG_BBOX["lat_min"],
    #     maximum_latitude=LIANYUNGANG_BBOX["lat_max"],
    #     start_datetime=date.strftime("%Y-%m-%d"),
    #     end_datetime=date.strftime("%Y-%m-%d"),
    # )

    return _generate_simulated_sss(date)


def _generate_simulated_sss(date: datetime) -> dict:
    """
    生成连云港海域模拟 SSS 数据
    连云港海域受沂河、灌河等河流注入影响，盐度季节变化明显
    夏季丰水期 ~28-30 psu，冬季枯水期 ~31-33 psu
    """
    day_of_year = date.timetuple().tm_yday

    # 盐度基础值 + 季节调制（夏季低、冬季高）
    annual_mean = 30.5
    amplitude = 1.5
    sss_base = annual_mean - amplitude * np.sin(2 * np.pi * (day_of_year - 105) / 365)

    lons = np.linspace(LIANYUNGANG_BBOX["lon_min"], LIANYUNGANG_BBOX["lon_max"], 10)
    lats = np.linspace(LIANYUNGANG_BBOX["lat_min"], LIANYUNGANG_BBOX["lat_max"], 10)

    np.random.seed(int(date.strftime("%Y%m%d")) + 1000)
    noise = np.random.normal(0, 0.3, (10, 10))
    grid = sss_base + noise

    # 近岸河口盐度较低
    for i in range(10):
        grid[i, :] += 0.8 * (i / 10)

    # 近岸（左边，即西侧）受河流影响盐度更低
    for j in range(10):
        grid[:, j] -= 0.5 * (1 - j / 10)

    from config import AQUACULTURE_SITES
    site_values = []
    for site in AQUACULTURE_SITES:
        lon_idx = np.argmin(np.abs(lons - site["lon"]))
        lat_idx = np.argmin(np.abs(lats - site["lat"]))
        site_values.append({
            "name": site["name"],
            "lon": site["lon"],
            "lat": site["lat"],
            "sss": round(float(grid[lat_idx, lon_idx]), 2),
        })

    return {
        "date": date.strftime("%Y-%m-%d"),
        "source": "simulated",
        "bbox": LIANYUNGANG_BBOX,
        "mean_sss": round(float(grid.mean()), 2),
        "min_sss": round(float(grid.min()), 2),
        "max_sss": round(float(grid.max()), 2),
        "grid": {
            "lons": lons.tolist(),
            "lats": lats.tolist(),
            "values": grid.tolist(),
        },
        "sites": site_values,
        "unit": "psu",
    }


async def get_sss_timeseries(days: int = 7) -> list[dict]:
    """获取过去 N 天的 SSS 时间序列"""
    results = []
    for i in range(days, 0, -1):
        date = datetime.utcnow() - timedelta(days=i)
        data = await fetch_sss_from_cmems(date)
        results.append({
            "date": data["date"],
            "mean_sss": data["mean_sss"],
            "min_sss": data["min_sss"],
            "max_sss": data["max_sss"],
        })
    return results


async def get_current_sss() -> dict:
    """获取当前 SSS 数据"""
    return await fetch_sss_from_cmems()
