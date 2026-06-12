import { useEffect, useRef, useState, useCallback } from 'react'
import * as echarts from 'echarts'
import { getChlTimeseries, getCurrentChl, getBloomAlerts } from '../services/api'
import type { ChlData, Alert } from '../types'

function getRiskEmoji(level: number) {
  switch (level) {
    case 3: return '🔴'
    case 2: return '🟠'
    case 1: return '🟡'
    default: return '🟢'
  }
}

function getRiskLabel(level: number) {
  switch (level) {
    case 3: return '严重藻华风险'
    case 2: return '藻华警告'
    case 1: return 'Chl-a 偏高'
    default: return '正常'
  }
}

export default function AlgalBloomPanel() {
  const chartRef = useRef<HTMLDivElement>(null)
  const chartInstance = useRef<echarts.ECharts | null>(null)
  const [chlData, setChlData] = useState<ChlData | null>(null)
  const [alerts, setAlerts] = useState<Alert[]>([])
  const [days, setDays] = useState(14)
  const [loading, setLoading] = useState(false)

  const loadData = useCallback(async () => {
    setLoading(true)
    try {
      const [current, alertData, tsData] = await Promise.all([
        getCurrentChl(),
        getBloomAlerts(),
        getChlTimeseries(days),
      ])
      setChlData(current)
      setAlerts(alertData.alerts || [])

      // 渲染趋势图
      if (!chartRef.current) return
      if (!chartInstance.current) {
        chartInstance.current = echarts.init(chartRef.current, 'dark')
      }

      const ts = tsData.timeseries || tsData
      const dates = ts.map((d: any) => d.date)
      const meanVals = ts.map((d: any) => d.mean_chl)
      const maxVals = ts.map((d: any) => d.max_chl)

      // 阈值线
      const warningLine = Array(dates.length).fill(10)
      const dangerLine = Array(dates.length).fill(20)

      const option: echarts.EChartsOption = {
        backgroundColor: '#0a1628',
        title: {
          text: `Chl-a 浓度趋势与藻华风险评估 (近 ${days} 天)`,
          subtext: '数据源: CMEMS Ocean Colour / NASA OceanColor MODIS',
          left: 'center',
          top: 8,
          textStyle: { color: '#e0e0e0', fontSize: 16 },
          subtextStyle: { color: '#8899aa', fontSize: 11 },
        },
        tooltip: {
          trigger: 'axis',
          axisPointer: { type: 'cross' },
          formatter: (params: any) => {
            let result = `<strong>${params[0].axisValue}</strong><br/>`
            params.forEach((p: any) => {
              result += `${p.marker} ${p.seriesName}: ${p.value} mg/m³<br/>`
            })
            return result
          },
        },
        legend: {
          data: ['平均 Chl-a', '峰值 Chl-a', '黄色预警线 (10)', '橙色预警线 (20)'],
          top: 40,
          textStyle: { color: '#8899aa' },
        },
        grid: { left: 60, right: 40, top: 80, bottom: 50 },
        xAxis: {
          type: 'category',
          data: dates,
          axisLabel: { color: '#8899aa', rotate: 30, formatter: (v: string) => v.slice(5) },
          axisLine: { lineStyle: { color: '#334455' } },
        },
        yAxis: {
          type: 'value',
          name: 'Chl-a (mg/m³)',
          nameTextStyle: { color: '#8899aa' },
          axisLabel: { color: '#8899aa' },
          splitLine: { lineStyle: { color: '#1a2a3a' } },
        },
        series: [
          {
            name: '平均 Chl-a',
            type: 'bar',
            data: meanVals,
            itemStyle: {
              color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
                { offset: 0, color: '#2ed573' },
                { offset: 0.5, color: '#ffc048' },
                { offset: 1, color: '#ff4757' },
              ]),
            },
          },
          {
            name: '峰值 Chl-a',
            type: 'line',
            data: maxVals,
            smooth: true,
            lineStyle: { color: '#ff6b6b', width: 2 },
            itemStyle: { color: '#ff6b6b' },
            symbol: 'triangle',
            symbolSize: 10,
          },
          {
            name: '黄色预警线 (10)',
            type: 'line',
            data: warningLine,
            lineStyle: { color: '#ffc048', width: 1.5, type: 'dashed' },
            itemStyle: { color: '#ffc048' },
            symbol: 'none',
          },
          {
            name: '橙色预警线 (20)',
            type: 'line',
            data: dangerLine,
            lineStyle: { color: '#ff6b35', width: 1.5, type: 'dashed' },
            itemStyle: { color: '#ff6b35' },
            symbol: 'none',
          },
        ],
      }

      chartInstance.current.setOption(option, true)
    } catch (err) {
      console.error('加载藻华数据失败:', err)
    } finally {
      setLoading(false)
    }
  }, [days])

  useEffect(() => {
    loadData()
  }, [loadData])

  useEffect(() => {
    const handleResize = () => chartInstance.current?.resize()
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  const riskLevel = chlData?.risk_level || 0

  return (
    <div className="bloom-panel">
      {/* 藻华风险状态卡 */}
      <div className="bloom-status-bar">
        <div className={`bloom-status-card level-${riskLevel}`}>
          <div className="bloom-status-icon">{getRiskEmoji(riskLevel)}</div>
          <div className="bloom-status-info">
            <div className="bloom-status-title">{getRiskLabel(riskLevel)}</div>
            <div className="bloom-status-desc">
              均值: {chlData?.mean_chl || '--'} mg/m³ | 峰值: {chlData?.max_chl || '--'} mg/m³
            </div>
            {chlData?.area && (
              <div className="bloom-area-info">
                藻华覆盖面积: {chlData.area.bloom_area_km2} km²
                ({chlData.area.bloom_coverage_pct}% 海域)
              </div>
            )}
          </div>
        </div>

        <div className="bloom-thresholds">
          <div className="threshold-item level-0">🟢 &lt;10 mg/m³ 正常</div>
          <div className="threshold-item level-1">🟡 10–20 mg/m³ 关注</div>
          <div className="threshold-item level-2">🟠 20–50 mg/m³ 警告</div>
          <div className="threshold-item level-3">🔴 &gt;50 mg/m³ 严重</div>
        </div>
      </div>

      {/* 趋势图 */}
      <div className="chart-toolbar">
        <span className="chart-label">显示天数:</span>
        {[7, 14, 30].map((d) => (
          <button
            key={d}
            className={`chart-days-btn ${days === d ? 'active' : ''}`}
            onClick={() => setDays(d)}
          >
            {d} 天
          </button>
        ))}
        <button className="chart-days-btn refresh" onClick={loadData}>
          🔄 刷新
        </button>
        {loading && <span className="chart-loading">加载中...</span>}
      </div>
      <div ref={chartRef} className="chart-container" />

      {/* 藻华告警列表 */}
      {alerts.length > 0 && (
        <div className="bloom-alerts-section">
          <h3>🚨 藻华相关告警</h3>
          <div className="alert-list">
            {alerts.map((alert, i) => (
              <div key={i} className={`alert-item alert-${alert.level}`}>
                <div className="alert-title">{alert.title}</div>
                <div className="alert-message">{alert.message}</div>
                <div className="alert-time">{alert.timestamp}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
