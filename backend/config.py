"""
海洋雷达监测系统 — 配置模块
连云港海域监测参数配置
"""

# 连云港海域边界 [lon_min, lat_min, lon_max, lat_max]
LIANYUNGANG_BBOX = {
    "lon_min": 119.0,
    "lat_min": 34.0,
    "lon_max": 122.0,
    "lat_max": 36.0,
}

# 海域中心点（用于地图默认定位）
CENTER_LON = 120.5
CENTER_LAT = 35.0

# 藻华检测阈值
ALGAL_BLOOM_CONFIG = {
    "chl_threshold_warning": 10.0,    # Chl-a > 10 mg/m³ → 黄色预警
    "chl_threshold_danger": 20.0,     # Chl-a > 20 mg/m³ → 橙色预警
    "chl_threshold_severe": 50.0,     # Chl-a > 50 mg/m³ → 红色预警
    "trend_days": 3,                  # 连续 N 天上升判定趋势
    "trend_threshold_pct": 0.15,      # 日均增长率 > 15% 加速预警
}

# 异常检测阈值
ANOMALY_CONFIG = {
    "sst_anomaly_warning": 2.0,       # SST 偏离气候态 > 2°C 告警
    "sss_anomaly_warning": 1.5,       # SSS 偏离气候态 > 1.5 psu 告警
}

# 数据更新策略
UPDATE_CONFIG = {
    "cache_hours": 6,                 # 数据缓存有效期（小时）
    "check_interval_minutes": 60,     # 后台检查间隔（分钟）
    "retry_count": 3,                 # 下载失败重试次数
}

# CMEMS 凭据（需用户填入）
CMEMS_USERNAME = ""
CMEMS_PASSWORD = ""

# NOAA OISST 公开访问 URL
NOAA_OISST_URL = "https://www.ncei.noaa.gov/data/sea-surface-temperature-optimum-interpolation/v2.1/access/avhrr/"

# NASA OceanColor 公开数据（需要注册免费帐号获取 app key）
NASA_OCEANCOLOR_BASE = "https://oceandata.sci.gsfc.nasa.gov/cgi/getfile/"

# 养殖区关注点位（可扩展）
AQUACULTURE_SITES = [
    {"name": "连云港近海养殖区A", "lon": 119.8, "lat": 34.8},
    {"name": "连云港近海养殖区B", "lon": 120.3, "lat": 35.1},
    {"name": "连云港远海养殖区",  "lon": 121.0, "lat": 34.5},
    {"name": "海州湾养殖区",      "lon": 119.5, "lat": 34.9},
]
