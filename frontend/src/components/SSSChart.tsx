import { useEffect, useRef, useState } from 'react'
import * as echarts from 'echarts'
import { getSSSTimeseries, getSSSClimatology } from '../services/api'

export default function SSSChart() {
  const chartRef = useRef<HTMLDivElement>(null)
  const chartInstance = useRef<echarts.ECharts | null>(null)
  const [days, setDays] = useState(7)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    async function loadData() {
      setLoading(true)
      try {
        const [tsData, climData] = await Promise.all([
          getSSSTimeseries(days),
          getSSSClimatology(),
        ])

        if (!chartRef.current) return
        if (!chartInstance.current) {
          chartInstance.current = echarts.init(chartRef.current, 'dark')
        }

        const dates = tsData.map((d: any) => d.date)
        const meanVals = tsData.map((d: any) => d.mean_sss)
        const minVals = tsData.map((d: any) => d.min_sss)
        const maxVals = tsData.map((d: any) => d.max_sss)

        const option: echarts.EChartsOption = {
          backgroundColor: '#0a1628',
          title: {
            text: `连云港海域 SSS 海表盐度趋势 (近 ${days} 天)`,
            subtext: '数据源: CMEMS SMOS / 模拟数据',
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
            data: ['平均 SSS', '最高 SSS', '最低 SSS'],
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
            name: '盐度 (psu)',
            nameTextStyle: { color: '#8899aa' },
            axisLabel: { color: '#8899aa' },
            splitLine: { lineStyle: { color: '#1a2a3a' } },
            min: (value: { min: number }) => Math.floor(value.min - 1),
            max: (value: { max: number }) => Math.ceil(value.max + 1),
          },
          series: [
            {
              name: '平均 SSS',
              type: 'line',
              data: meanVals,
              smooth: true,
              lineStyle: { color: '#5b9bd5', width: 2.5 },
              itemStyle: { color: '#5b9bd5' },
              areaStyle: {
                color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
                  { offset: 0, color: 'rgba(91,155,213,0.3)' },
                  { offset: 1, color: 'rgba(91,155,213,0.02)' },
                ]),
              },
            },
            {
              name: '最高 SSS',
              type: 'line',
              data: maxVals,
              smooth: true,
              lineStyle: { color: '#7ec8e3', width: 1.5, type: 'dashed' },
              itemStyle: { color: '#7ec8e3' },
            },
            {
              name: '最低 SSS',
              type: 'line',
              data: minVals,
              smooth: true,
              lineStyle: { color: '#3a6b8c', width: 1.5, type: 'dashed' },
              itemStyle: { color: '#3a6b8c' },
            },
          ],
        }

        chartInstance.current.setOption(option, true)
      } catch (err) {
        console.error('加载 SSS 图表失败:', err)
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
