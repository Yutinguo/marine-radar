"""
异常检测模块
检测 SST/SSS 偏离气候态的异常情况
"""

from typing import Optional

from config import ANOMALY_CONFIG


# 连云港海域月气候态均值（SST: °C, SSS: psu）
# 基于历史卫星数据统计的参考值
SST_CLIMATOLOGY = {
    1: 5.5, 2: 4.8, 3: 7.2, 4: 11.5, 5: 16.8,
    6: 21.2, 7: 25.5, 8: 27.2, 9: 24.0, 10: 18.5,
    11: 13.0, 12: 8.0,
}

SSS_CLIMATOLOGY = {
    1: 32.0, 2: 32.2, 3: 31.8, 4: 31.2, 5: 30.5,
    6: 29.8, 7: 28.5, 8: 28.0, 9: 29.2, 10: 30.0,
    11: 31.0, 12: 31.8,
}


def get_climatology_sst(month: int) -> float:
    """获取指定月份 SST 气候态均值"""
    return SST_CLIMATOLOGY.get(month, 15.0)


def get_climatology_sss(month: int) -> float:
    """获取指定月份 SSS 气候态均值"""
    return SSS_CLIMATOLOGY.get(month, 30.5)


def detect_sst_anomaly(current_sst: float, month: int) -> dict:
    """
    SST 异常检测
    返回异常等级和信息
    """
    climatology = get_climatology_sst(month)
    anomaly = current_sst - climatology
    abs_anomaly = abs(anomaly)

    threshold = ANOMALY_CONFIG["sst_anomaly_warning"]

    if abs_anomaly > threshold * 2:
        level = "severe"
        direction = "偏高" if anomaly > 0 else "偏低"
        message = f"SST 严重异常：当前 {current_sst}°C，气候态 {climatology}°C，"
        message += f"异常{abs_anomaly:.1f}°C。养殖物种可能出现应激反应。"
    elif abs_anomaly > threshold:
        level = "warning"
        direction = "偏高" if anomaly > 0 else "偏低"
        message = f"SST 异常{abs_anomaly:.1f}°C（当前 {current_sst}°C），建议关注养殖品种耐受范围。"
    else:
        level = "normal"
        direction = "正常"
        message = f"SST 正常，当前 {current_sst}°C，接近气候态均值 {climatology}°C。"

    return {
        "level": level,
        "anomaly": round(anomaly, 2),
        "current_sst": current_sst,
        "climatology_sst": climatology,
        "month": month,
        "direction": direction,
        "message": message,
    }


def detect_sss_anomaly(current_sss: float, month: int) -> dict:
    """
    SSS 异常检测
    """
    climatology = get_climatology_sss(month)
    anomaly = current_sss - climatology
    abs_anomaly = abs(anomaly)

    threshold = ANOMALY_CONFIG["sss_anomaly_warning"]

    if abs_anomaly > threshold * 2:
        level = "severe"
        direction = "偏高" if anomaly > 0 else "偏低"
        message = f"SSS 严重异常：当前 {current_sss} psu，气候态 {climatology} psu，"
        message += f"偏差{abs_anomaly:.1f} psu。可能由强降水或河流径流剧变引起。"
    elif abs_anomaly > threshold:
        level = "warning"
        direction = "偏高" if anomaly > 0 else "偏低"
        message = f"SSS 异常{abs_anomaly:.1f} psu（当前 {current_sss} psu），注意盐度变化对养殖的影响。"
    else:
        level = "normal"
        direction = "正常"
        message = f"SSS 正常，当前 {current_sss} psu，接近气候态均值 {climatology} psu。"

    return {
        "level": level,
        "anomaly": round(anomaly, 2),
        "current_sss": current_sss,
        "climatology_sss": climatology,
        "month": month,
        "direction": direction,
        "message": message,
    }
