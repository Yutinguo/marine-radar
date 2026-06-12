import MapView from './MapView'
import type { DashboardSummary } from '../types'

interface Props {
  summary: DashboardSummary | null
  loading: boolean
}

function getRiskColor(level: number): string {
  switch (level) {
    case 3: return '#ff4757'
    case 2: return '#ff6b35'
    case 1: return '#ffc048'
    default: return '#2ed573'
  }
}

function getRiskBg(level: number): string {
  switch (level) {
    case 3: return 'rgba(255,71,87,0.15)'
    case 2: return 'rgba(255,107,53,0.15)'
    case 1: return 'rgba(255,192,72,0.15)'
    default: return 'rgba(46,213,115,0.15)'
  }
}

function getAnomalyClass(level: string): string {
  switch (level) {
    case 'severe': return 'anomaly-danger'
    case 'warning': return 'anomaly-warning'
    default: return 'anomaly-normal'
  }
}

export default function Dashboard({ summary, loading }: Props) {
  if (loading || !summary) {
    return <div className="dashboard-loading">加载中...</div>
  }

  const { sst, sss, chl, alerts } = summary
  const sstAnomalyClass = getAnomalyClass(sst.anomaly.level)
  const sssAnomalyClass = getAnomalyClass(sss.anomaly.level)
  const riskColor = getRiskColor(chl.risk_level)
  const riskBg = getRiskBg(chl.risk_level)

  return (
    <div className="dashboard">
      {/* 指标卡片 */}
      <div className="metric-cards">
        {/* SST 卡片 */}
        <div className={`metric-card ${sstAnomalyClass}`}>
          <div className="card-header">
            <span className="card-icon">🌡️</span>
            <span className="card-title">海表温度 SST</span>
          </div>
          <div className="card-value">
            {sst.value} <small>{sst.unit}</small>
          </div>
          <div className="card-range">
            范围: {sst.min} – {sst.max} {sst.unit}
          </div>
          <div className={`anomaly-tag ${sstAnomalyClass}`}>
            {sst.anomaly.level === 'normal' ? '✅' : sst.anomaly.level === 'warning' ? '⚠️' : '🔴'}
            {' '}{sst.anomaly.message.slice(0, 40)}...
          </div>
          {sst.sites.length > 0 && (
            <div className="card-sites">
              {sst.sites.map((site, i) => (
                <div key={i} className="site-row">
                  <span className="site-name">{site.name}</span>
                  <span className="site-value">{site.sst} {sst.unit}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* SSS 卡片 */}
        <div className={`metric-card ${sssAnomalyClass}`}>
          <div className="card-header">
            <span className="card-icon">🧂</span>
            <span className="card-title">海表盐度 SSS</span>
          </div>
          <div className="card-value">
            {sss.value} <small>{sss.unit}</small>
          </div>
          <div className="card-range">
            范围: {sss.min} – {sss.max} {sss.unit}
          </div>
          <div className={`anomaly-tag ${sssAnomalyClass}`}>
            {sss.anomaly.level === 'normal' ? '✅' : sss.anomaly.level === 'warning' ? '⚠️' : '🔴'}
            {' '}{sss.anomaly.message.slice(0, 40)}...
          </div>
          {sss.sites.length > 0 && (
            <div className="card-sites">
              {sss.sites.map((site, i) => (
                <div key={i} className="site-row">
                  <span className="site-name">{site.name}</span>
                  <span className="site-value">{site.sss} {sss.unit}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Chl-a 卡片 */}
        <div className="metric-card" style={{ borderColor: riskColor }}>
          <div className="card-header">
            <span className="card-icon">🦠</span>
            <span className="card-title">叶绿素 Chl-a</span>
          </div>
          <div className="card-value">
            {chl.value} <small>{chl.unit}</small>
          </div>
          <div className="card-range">
            峰值: {chl.max} {chl.unit}
          </div>
          <div className="risk-badge" style={{ background: riskBg, color: riskColor }}>
            {chl.risk_level >= 3 ? '🔴' : chl.risk_level >= 2 ? '🟠' : chl.risk_level >= 1 ? '🟡' : '🟢'}
            {' '}{chl.risk_label}
          </div>
          {chl.trend && (
            <div className="trend-info">
              {chl.trend.trend === 'rapid_increase' ? '📈' :
               chl.trend.trend === 'increasing' ? '📈' :
               chl.trend.trend === 'decreasing' ? '📉' : '➡️'}
              {' '}{chl.trend.message}
            </div>
          )}
        </div>

        {/* 告警卡片 */}
        <div className={`metric-card ${alerts.length > 0 ? 'alerts-active' : ''}`}>
          <div className="card-header">
            <span className="card-icon">🔔</span>
            <span className="card-title">告警中心</span>
            {alerts.length > 0 && (
              <span className="alert-count-badge">{alerts.length}</span>
            )}
          </div>
          {alerts.length === 0 ? (
            <div className="no-alerts">✅ 当前无告警，海域状况正常</div>
          ) : (
            <div className="alert-mini-list">
              {alerts.slice(0, 3).map((alert, i) => (
                <div key={i} className={`alert-mini-item alert-${alert.level}`}>
                  <span className="alert-mini-title">{alert.title}</span>
                  <span className="alert-mini-msg">{alert.message.slice(0, 50)}...</span>
                </div>
              ))}
              {alerts.length > 3 && (
                <div className="more-alerts">还有 {alerts.length - 3} 条告警...</div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* 海域地图 */}
      <div className="dashboard-map">
        <div className="section-header">
          <h3>🗺️ 连云港海域监测地图</h3>
          <span className="section-hint">SST 温度分布热力图 | 可切换查看 Chl-a 分布</span>
        </div>
        <MapView summary={summary} />
      </div>
    </div>
  )
}
