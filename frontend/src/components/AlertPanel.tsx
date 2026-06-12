import { useEffect, useState, useCallback } from 'react'
import { getBloomAlerts, getDashboardSummary } from '../services/api'
import type { Alert } from '../types'

interface Props {
  alerts: Alert[]
}

export default function AlertPanel({ alerts: initialAlerts }: Props) {
  const [alerts, setAlerts] = useState<Alert[]>(initialAlerts)
  const [loading, setLoading] = useState(false)
  const [filter, setFilter] = useState<'all' | 'danger' | 'warning' | 'info'>('all')

  const loadAlerts = useCallback(async () => {
    setLoading(true)
    try {
      const [bloomAlerts, summary] = await Promise.all([
        getBloomAlerts(),
        getDashboardSummary(),
      ])
      // 合并藻华告警和 SST/SSS 异常告警
      const allAlerts = [...(bloomAlerts.alerts || []), ...(summary.alerts || [])]
      setAlerts(allAlerts)
    } catch (err) {
      console.error('加载告警失败:', err)
      setAlerts(initialAlerts)
    } finally {
      setLoading(false)
    }
  }, [initialAlerts])

  useEffect(() => {
    loadAlerts()
  }, [loadAlerts])

  const filtered = filter === 'all'
    ? alerts
    : alerts.filter((a) => a.level === filter)

  const dangerCount = alerts.filter((a) => a.level === 'danger').length
  const warningCount = alerts.filter((a) => a.level === 'warning').length
  const infoCount = alerts.filter((a) => a.level === 'info').length

  return (
    <div className="alert-panel">
      <div className="alert-summary-bar">
        <div className="alert-summary-total">
          <span className="alert-big-count">{alerts.length}</span>
          <span className="alert-big-label">条告警</span>
        </div>
        <div className="alert-breakdown">
          <button
            className={`alert-filter-btn danger ${filter === 'danger' ? 'active' : ''}`}
            onClick={() => setFilter(filter === 'danger' ? 'all' : 'danger')}
          >
            🔴 严重 ({dangerCount})
          </button>
          <button
            className={`alert-filter-btn warning ${filter === 'warning' ? 'active' : ''}`}
            onClick={() => setFilter(filter === 'warning' ? 'all' : 'warning')}
          >
            🟠 警告 ({warningCount})
          </button>
          <button
            className={`alert-filter-btn info ${filter === 'info' ? 'active' : ''}`}
            onClick={() => setFilter(filter === 'info' ? 'all' : 'info')}
          >
            🔵 提示 ({infoCount})
          </button>
        </div>
        <button className="refresh-btn" onClick={loadAlerts}>
          🔄 刷新
        </button>
      </div>

      {loading && <div className="alert-loading">更新中...</div>}

      {filtered.length === 0 ? (
        <div className="alert-empty">
          <span className="alert-empty-icon">✅</span>
          <p>暂无此类告警，海域监测状态正常</p>
        </div>
      ) : (
        <div className="alert-list-full">
          {filtered.map((alert, i) => (
            <div key={i} className={`alert-card alert-${alert.level}`}>
              <div className="alert-card-header">
                <span className={`alert-level-badge level-${alert.level}`}>
                  {alert.level === 'danger' ? '🔴 严重' :
                   alert.level === 'warning' ? '🟠 警告' : '🔵 提示'}
                </span>
                <span className="alert-timestamp">{alert.timestamp}</span>
              </div>
              <div className="alert-card-body">
                <h4>{alert.title}</h4>
                <p>{alert.message}</p>
              </div>
              <div className="alert-card-footer">
                <button className="alert-action-btn">查看详情</button>
                <button className="alert-dismiss-btn">忽略</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
