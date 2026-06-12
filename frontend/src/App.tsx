import { useState, useEffect, useCallback } from 'react'
import Dashboard from './components/Dashboard'
import MapView from './components/MapView'
import SSTChart from './components/SSTChart'
import SSSChart from './components/SSSChart'
import AlgalBloomPanel from './components/AlgalBloomPanel'
import AlertPanel from './components/AlertPanel'
import { getDashboardSummary, healthCheck } from './services/api'
import type { DashboardSummary } from './types'

type TabKey = 'dashboard' | 'sst-chart' | 'sss-chart' | 'bloom' | 'alerts'

const TABS: { key: TabKey; label: string; emoji: string }[] = [
  { key: 'dashboard', label: '仪表盘', emoji: '📊' },
  { key: 'sst-chart', label: '海温趋势', emoji: '🌡️' },
  { key: 'sss-chart', label: '盐度趋势', emoji: '🧂' },
  { key: 'bloom', label: '藻华监测', emoji: '🦠' },
  { key: 'alerts', label: '告警中心', emoji: '🔔' },
]

export default function App() {
  const [summary, setSummary] = useState<DashboardSummary | null>(null)
  const [activeTab, setActiveTab] = useState<TabKey>('dashboard')
  const [backendOnline, setBackendOnline] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchData = useCallback(async () => {
    try {
      setError(null)
      const data = await getDashboardSummary()
      setSummary(data)
      setBackendOnline(true)
    } catch (err) {
      setBackendOnline(false)
      setError('无法连接到后端服务，请确认 Python 后端已启动 (端口 8000)')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    // 等待后端就绪
    let attempts = 0
    const checkBackend = async () => {
      try {
        await healthCheck()
        setBackendOnline(true)
        fetchData()
      } catch {
        attempts++
        if (attempts < 30) {
          setTimeout(checkBackend, 1000)
        } else {
          setError('后端服务启动超时，请检查 Python 环境')
          setLoading(false)
        }
      }
    }
    checkBackend()

    // 定时刷新（5分钟）
    const interval = setInterval(fetchData, 5 * 60 * 1000)
    return () => clearInterval(interval)
  }, [fetchData])

  if (loading) {
    return (
      <div className="app-loading">
        <div className="loading-spinner">
          <span className="radar-icon">📡</span>
          <div className="pulse-ring"></div>
        </div>
        <h2>海洋雷达监测系统</h2>
        <p>正在连接后端服务...</p>
        {error && <p className="error-text">{error}</p>}
      </div>
    )
  }

  return (
    <div className="app">
      {/* 顶部导航栏 */}
      <header className="app-header">
        <div className="header-left">
          <span className="header-icon">📡</span>
          <h1>海洋雷达监测系统</h1>
          <span className="header-subtitle">连云港海域</span>
          <span className={`status-badge ${backendOnline ? 'online' : 'offline'}`}>
            {backendOnline ? '● 在线' : '● 离线'}
          </span>
        </div>
        <div className="header-right">
          {summary && (
            <span className="update-time">
              更新于 {new Date(summary.update_time).toLocaleString('zh-CN')}
            </span>
          )}
          <button className="refresh-btn" onClick={fetchData}>
            🔄 刷新
          </button>
        </div>
      </header>

      {/* 导航标签 */}
      <nav className="tab-nav">
        {TABS.map((tab) => (
          <button
            key={tab.key}
            className={`tab-btn ${activeTab === tab.key ? 'active' : ''}`}
            onClick={() => setActiveTab(tab.key)}
          >
            {summary && tab.key === 'alerts' && summary.alert_count > 0 && (
              <span className="tab-badge">{summary.alert_count}</span>
            )}
            <span className="tab-emoji">{tab.emoji}</span>
            {tab.label}
          </button>
        ))}
      </nav>

      {/* 主内容区 */}
      <main className="app-main">
        {activeTab === 'dashboard' && <Dashboard summary={summary} loading={loading} />}
        {activeTab === 'sst-chart' && <SSTChart />}
        {activeTab === 'sss-chart' && <SSSChart />}
        {activeTab === 'bloom' && <AlgalBloomPanel />}
        {activeTab === 'alerts' && <AlertPanel alerts={summary?.alerts || []} />}
      </main>

      {/* 底部状态栏 */}
      <footer className="app-footer">
        <span>监测范围: 34°N–36°N, 119°E–122°E</span>
        <span>|</span>
        <span>数据源: CMEMS / NOAA / NASA OceanColor</span>
        <span>|</span>
        <span>养殖区点位: 4 个</span>
      </footer>
    </div>
  )
}
