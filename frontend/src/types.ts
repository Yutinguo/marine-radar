/**
 * 海洋雷达监测系统 — 类型定义
 */

// 网格数据
export interface GridData {
  lons: number[]
  lats: number[]
  values: number[][]
}

// 养殖区点位
export interface SiteData {
  name: string
  lon: number
  lat: number
  sst?: number
  sss?: number
  chl?: number
}

// 异常检测结果
export interface AnomalyResult {
  level: 'normal' | 'warning' | 'severe'
  anomaly: number
  direction: string
  message: string
}

// SST 数据
export interface SSTData {
  date: string
  source: string
  mean_sst: number
  min_sst: number
  max_sst: number
  grid: GridData
  sites: SiteData[]
  unit: string
  anomaly?: AnomalyResult
}

// SSS 数据
export interface SSSData {
  date: string
  source: string
  mean_sss: number
  min_sss: number
  max_sss: number
  grid: GridData
  sites: SiteData[]
  unit: string
  anomaly?: AnomalyResult
}

// Chl-a 数据
export interface ChlData {
  date: string
  source: string
  mean_chl: number
  max_chl: number
  grid: GridData
  sites: SiteData[]
  risk_level: number  // 0-3
  risk_label: string
  bloom_detected: boolean
  unit: string
  area?: BloomAreaInfo
}

// 藻华面积信息
export interface BloomAreaInfo {
  total_area_km2: number
  bloom_area_km2: number
  bloom_coverage_pct: number
  threshold_mg_m3: number
}

// 趋势分析
export interface TrendAnalysis {
  trend: string
  avg_change_pct: number
  all_rising: boolean
  message: string
}

// 告警
export interface Alert {
  level: 'danger' | 'warning' | 'info'
  title: string
  message: string
  timestamp: string
}

// 仪表盘总览
export interface DashboardSummary {
  sst: {
    value: number
    min: number
    max: number
    unit: string
    anomaly: AnomalyResult
    sites: SiteData[]
  }
  sss: {
    value: number
    min: number
    max: number
    unit: string
    anomaly: AnomalyResult
    sites: SiteData[]
  }
  chl: {
    value: number
    max: number
    unit: string
    risk_level: number
    risk_label: string
    bloom_detected: boolean
    trend: TrendAnalysis
  }
  alerts: Alert[]
  alert_count: number
  monitoring_area: {
    lon_min: number
    lat_min: number
    lon_max: number
    lat_max: number
  }
  update_time: string
}

// 时序数据点
export interface TimeSeriesPoint {
  date: string
  [key: string]: string | number | boolean | undefined
}
