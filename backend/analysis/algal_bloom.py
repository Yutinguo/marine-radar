"""
藻华检测分析模块
基于 Chlorophyll-a 浓度进行藻华（赤潮/绿潮）识别与风险评级

判定逻辑:
  - Chl-a 浓度分级：正常(<10) / 黄色(10-20) / 橙色(20-50) / 红色(>50) mg/m³
  - 趋势分析：连续N天上升 + 增长率超阈值 → 升级预警
  - 面积估算：统计超标网格点数 × 网格面积
"""

from typing import Tuple, Optional

from config import ALGAL_BLOOM_CONFIG, LIANYUNGANG_BBOX


def classify_bloom_risk(mean_chl: float, max_chl: float) -> Tuple[int, str]:
    """
    根据 Chl-a 浓度判定藻华风险等级

    返回: (risk_level, risk_label)
      0 - 正常    (green)
      1 - 关注    (yellow)
      2 - 警告    (orange)
      3 - 严重    (red)
    """
    thresholds = [
        (ALGAL_BLOOM_CONFIG["chl_threshold_severe"], 3, "严重 - 极可能爆发大规模藻华"),
        (ALGAL_BLOOM_CONFIG["chl_threshold_danger"], 2, "警告 - 藻华正在发展"),
        (ALGAL_BLOOM_CONFIG["chl_threshold_warning"], 1, "关注 - Chl-a浓度偏高"),
    ]

    # 用 max_chl 判断峰值风险，mean_chl 作为辅助
    for threshold, level, label in thresholds:
        if max_chl > threshold:
            return level, label

    return 0, "正常 - 未检测到藻华迹象"


def analyze_bloom_trend(
    timeseries: list[dict],
) -> dict:
    """
    分析 Chl-a 时间序列趋势

    输入: timeseries list[dict], 每个 dict 含 date, mean_chl, max_chl
    返回: 趋势分析结果
    """
    if len(timeseries) < 3:
        return {"trend": "insufficient_data", "trend_pct": 0, "message": "数据不足，需至少3天数据"}

    # 取最近 N 天
    trend_days = ALGAL_BLOOM_CONFIG["trend_days"]
    recent = timeseries[-trend_days:]

    mean_values = [d["mean_chl"] for d in recent]

    # 计算日均增长率
    changes = []
    for i in range(1, len(mean_values)):
        if mean_values[i - 1] > 0:
            change_pct = (mean_values[i] - mean_values[i - 1]) / mean_values[i - 1]
        else:
            change_pct = 0
        changes.append(change_pct)

    avg_change_pct = sum(changes) / len(changes) if changes else 0

    # 判断趋势
    threshold = ALGAL_BLOOM_CONFIG["trend_threshold_pct"]
    all_rising = all(c > 0 for c in changes)

    if all_rising and avg_change_pct > threshold:
        trend = "rapid_increase"
        message = f"Chl-a 快速上升（日均 +{avg_change_pct*100:.1f}%），藻华风险加剧"
    elif all_rising:
        trend = "increasing"
        message = f"Chl-a 持续上升（日均 +{avg_change_pct*100:.1f}%），需密切关注"
    elif avg_change_pct < -threshold:
        trend = "decreasing"
        message = f"Chl-a 下降趋势（日均 {avg_change_pct*100:.1f}%），风险缓解"
    else:
        trend = "stable"
        message = "Chl-a 浓度稳定"

    return {
        "trend": trend,
        "avg_change_pct": round(avg_change_pct * 100, 2),
        "all_rising": all_rising,
        "message": message,
    }


def estimate_bloom_area(grid_values: list[list[float]], lon_min: float,
                        lat_min: float, lon_max: float, lat_max: float) -> dict:
    """
    估算藻华影响面积
    通过统计超过阈值的网格点比例 × 海域总面积
    """
    import numpy as np
    arr = np.array(grid_values)
    threshold = ALGAL_BLOOM_CONFIG["chl_threshold_warning"]

    # 超过阈值的网格点
    bloom_mask = arr > threshold
    bloom_ratio = bloom_mask.sum() / arr.size

    # 海域总面积估算 (近似矩形面积, 单位 km²)
    # 1°纬度 ≈ 111 km, 1°经度 ≈ 111 * cos(lat) km
    import math
    mid_lat = (lat_min + lat_max) / 2
    km_per_deg_lat = 111.0
    km_per_deg_lon = 111.0 * math.cos(math.radians(mid_lat))
    total_area = (lon_max - lon_min) * km_per_deg_lon * (lat_max - lat_min) * km_per_deg_lat

    bloom_area = total_area * bloom_ratio

    return {
        "total_area_km2": round(total_area, 0),
        "bloom_area_km2": round(bloom_area, 1),
        "bloom_coverage_pct": round(bloom_ratio * 100, 1),
        "threshold_mg_m3": threshold,
    }


def generate_bloom_alerts(chl_data: dict, trend_analysis: dict) -> list[dict]:
    """
    根据 Chl-a 数据和趋势分析生成告警
    """
    alerts = []
    risk_level = chl_data.get("risk_level", 0)

    if risk_level >= 3:
        alerts.append({
            "level": "danger",
            "title": "🚨 严重藻华预警",
            "message": f"Chl-a 峰值达 {chl_data['max_chl']} mg/m³，"
                       f"海域均值 {chl_data['mean_chl']} mg/m³。建议立即检查养殖区状况。",
            "timestamp": chl_data["date"],
        })
    elif risk_level >= 2:
        alerts.append({
            "level": "warning",
            "title": "⚠️ 藻华警告",
            "message": f"Chl-a 浓度异常偏高（峰值 {chl_data['max_chl']} mg/m³）。"
                       f"建议加强监测，准备应对措施。",
            "timestamp": chl_data["date"],
        })

    # 趋势告警
    if trend_analysis.get("trend") == "rapid_increase" and risk_level >= 1:
        alerts.append({
            "level": "warning",
            "title": "📈 藻华快速扩散",
            "message": trend_analysis["message"],
            "timestamp": chl_data["date"],
        })

    # 检查养殖区点位
    for site in chl_data.get("sites", []):
        if site.get("chl", 0) > ALGAL_BLOOM_CONFIG["chl_threshold_danger"]:
            alerts.append({
                "level": "danger",
                "title": f"🔴 养殖区告警: {site['name']}",
                "message": f"Chl-a 浓度 {site['chl']} mg/m³，超过安全阈值，"
                           f"建议采取防护措施。",
                "timestamp": chl_data["date"],
            })

    return alerts
