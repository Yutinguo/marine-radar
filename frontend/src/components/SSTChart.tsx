import { useEffect, useRef, useState } from 'react'
import * as echarts from 'echarts'
import { getSSTTimeseries, getSSTClimatology } from '../services/api'

export default function SSTChart() {
  const chartRef = useRef<HTMLDivElement>(null)
  const chartInstance = useRef<echarts.ECharts | null>(null)
  const [days, setDays] = useState(7)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    async function loadData() {
      setLoading(true)
      try {
        const [tsData, climData] = await Promise.all([
          getSSTTimeseries(days),
          getSSTClimatology(),
        ])

        if (!chartRef.current) return
        if (!chartInstance.current) {
          chartInstance.current = echarts.init(chartRef.current, 'dark')
        }

        const dates = tsData.map((d: any) => d.date)
        const meanVals = tsData.map((d: any) => d.mean_sst)
        const minVals = tsData.map((d: any) => d.min_sst)
        const maxVals = tsData.map((d: any) => d.max_sst)

        const option: echarts.EChartsOption = {
          backgroundColor: '#0a1628',
          title: {
            text: `连云港海域 SST 海表温度趋势 (近 ${days} 天)`,
            subtext: '数据源: NOAA OISST / 模拟数据',
            left: 'center',
            top: 8,
            textStyle: { color: '#e0e0e0', fontSize: 16 },
            subtextStyle: { color: '#8899aa', fontSize: 11 },
          },
          tooltip: {
            trigger: 'axis',
            axisPointer: { type: 'cross' },
          },
          legend: {
            data: ['平均 SST', '最高 SST', '最低 SST'],
            top: 40,
            textStyle: { color: '#8899aa' },
          },
          grid: { left: 60, right: 40, top: 80, bottom: 50 },
          xAxis: {
            type: 'category',
            data: dates,
            axisLabel: {
              color: '#8899aa',
              rotate: 30,
              formatter: (v: string) => v.slice(5),
            },
            axisLine: { lineStyle: { color: '#334455' } },
          },
          yAxis: {
            type: 'value',
            name: '温度 (°C)',
            nameTextStyle: { color: '#8899aa' },
            axisLabel: { color: '#8899aa' },
            splitLine: { lineStyle: { color: '#1a2a3a' } },
          },
          series: [
            {
              name: '平均 SST',
              type: 'line',
              data: meanVals,
              smooth: true,
              lineStyle: { color: '#ff6b6b', width: 2.5 },
              itemStyle: { color: '#ff6b6b' },
              areaStyle: {
                color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
                  { offset: 0, color: 'rgba(255,107,107,0.3)' },
                  { offset: 1, color: 'rgba(255,107,107,0.02)' },
                ]),
              },
            },
            {
              name: '最高 SST',
              type: 'line',
              data: maxVals,
              smooth: true,
              lineStyle: { color: '#ffa502', width: 1.5, type: 'dashed' },
              itemStyle: { color: '#ffa502' },
            },
            {
              name: '最低 SST',
              type: 'line',
              data: minVals,
              smooth: true,
              lineStyle: { color: '#70a1ff', width: 1.5, type: 'dashed' },
              itemStyle: { color: '#70a1ff' },
            },
          ],
        }

        chartInstance.current.setOption(option, true)
      } catch (err) {
        console.error('加载 SST 图表失败:', err)
      } finally {
        setLoading(false)
      }
    }

    loadData()
  }, [days])

  useEffect(() => {
    const handleResize = () => chartInstance.current?.resize()
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  return (
    <div className="chart-panel">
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
        {loading && <span className="chart-loading">加载中...</span>}
      </div>
      <div ref={chartRef} className="chart-container" />
    </div>
  )
}
