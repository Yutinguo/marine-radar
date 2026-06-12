/**
 * 后端 API 调用服务
 */

import type { DashboardSummary, SSTData, SSSData, ChlData } from '../types'

const API_BASE = 'http://127.0.0.1:8000'

async function fetchJSON<T>(url: string): Promise<T> {
  const response = await fetch(url)
  if (!response.ok) {
    throw new Error(`API 请求失败: ${response.status} ${response.statusText}`)
  }
  return response.json()
}

/** 获取仪表盘总览 */
export async function getDashboardSummary(): Promise<DashboardSummary> {
  return fetchJSON<DashboardSummary>(`${API_BASE}/api/summary`)
}

/** 获取最新 SST 数据 */
export async function getCurrentSST(): Promise<SSTData> {
  return fetchJSON<SSTData>(`${API_BASE}/api/sst/current`)
}

/** 获取 SST 时间序列 */
export async function getSSTTimeseries(days = 7): Promise<any[]> {
  return fetchJSON<any[]>(`${API_BASE}/api/sst/timeseries?days=${days}`)
}

/** 获取 SST 气候态 */
export async function getSSTClimatology(): Promise<any> {
  return fetchJSON<any>(`${API_BASE}/api/sst/climatology`)
}

/** 获取最新 SSS 数据 */
export async function getCurrentSSS(): Promise<SSSData> {
  return fetchJSON<SSSData>(`${API_BASE}/api/sss/current`)
}

/** 获取 SSS 时间序列 */
export async function getSSSTimeseries(days = 7): Promise<any[]> {
  return fetchJSON<any[]>(`${API_BASE}/api/sss/timeseries?days=${days}`)
}

/** 获取 SSS 气候态 */
export async function getSSSClimatology(): Promise<any> {
  return fetchJSON<any>(`${API_BASE}/api/sss/climatology`)
}

/** 获取最新 Chl-a 数据 */
export async function getCurrentChl(): Promise<ChlData> {
  return fetchJSON<ChlData>(`${API_BASE}/api/chl/current`)
}

/** 获取 Chl-a 时间序列 */
export async function getChlTimeseries(days = 7): Promise<any> {
  return fetchJSON<any>(`${API_BASE}/api/chl/timeseries?days=${days}`)
}

/** 获取藻华告警 */
export async function getBloomAlerts(): Promise<any> {
  return fetchJSON<any>(`${API_BASE}/api/chl/alerts`)
}

/** 健康检查 */
export async function healthCheck(): Promise<any> {
  return fetchJSON<any>(`${API_BASE}/api/health`)
}

/** 获取养殖区点位 */
export async function getAquacultureSites(): Promise<any> {
  return fetchJSON<any>(`${API_BASE}/api/aquaculture-sites`)
}
