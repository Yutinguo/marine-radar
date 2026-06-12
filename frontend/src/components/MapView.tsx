import { useEffect, useRef, useState } from 'react'
import * as echarts from 'echarts'
import { getCurrentSST, getCurrentChl } from '../services/api'
import type { DashboardSummary } from '../types'

interface Props {
  summary: DashboardSummary | null
}

type MapLayer = 'sst' | 'chl'

export default function MapView({ summary }: Props) {
  const chartRef = useRef<HTMLDivElement>(null)
  const chartInstance = useRef<echarts.ECharts | null>(null)
  const [layer, setLayer] = useState<MapLayer>('sst')
  const [sstData, setSstData] = useState<any>(null)
  const [chlData, setChlData] = useState<any>(null)
  const [loading, setLoading] = useState(false)

  // 加载网格数据
  useEffect(() => {
    async function loadGridData() {
      setLoading(true)
      try {
        const [sst, chl] = await Promise.all([getCurrentSST(), getCurrentChl()])
        setSstData(sst)
        setChlData(chl)
      } catch (err) {
        console.error('加载地图数据失败:', err)
      } finally {
        setLoading(false)
      }
    }
    loadGridData()
  }, [])

  // 渲染 ECharts 地图
  useEffect(() => {
    if (!chartRef.current) return

    if (!chartInstance.current) {
      chartInstance.current = echarts.init(chartRef.current, 'dark')
    }

    const gridData = layer === 'sst' ? sstData?.grid : chlData?.grid
    if (!gridData) return

    const { lons, lats, values } = gridData
    const unit = layer === 'sst' ? '°C' : 'mg/m³'
    const title = layer === 'sst' ? '海表温度 SST' : '叶绿素浓度 Chl-a'

    // 构建热力图数据
    const heatmapData: [number, number, number][] = []
    for (let i = 0; i < lats.length; i++) {
      for (let j = 0; j < lons.length; j++) {
        heatmapData.push([lons[j], lats[i], values[i][j]])
      }
    }

    // 构建散点数据（养殖区点位）
    const siteScatter = (summary?.sst?.sites || []).map((site) => ({
      name: site.name,
      value: [site.lon, site.lat, site.sst || 0],
    }))

    const option: echarts.EChartsOption = {
      backgroundColor: '#0a1628',
      title: {
        text: `${title} 空间分布`,
        subtext: `数据日期: ${layer === 'sst' ? sstData?.date : chlData?.date}`,
        left: 'center',
        top: 8,
        textStyle: { color: '#e0e0e0', fontSize: 16 },
        subtextStyle: { color: '#8899aa', fontSize: 11 },
      },
      tooltip: {
        trigger: 'item',
        formatter: (params: any) => {
          if (params.componentSubType === 'scatter') {
            return `${params.name}<br/>经度: ${params.value[0]}°E<br/>纬度: ${params.value[1]}°N<br/>${title}: ${params.value[2]} ${unit}`
          }
          return `经度: ${params.value[0]}°E<br/>纬度: ${params.value[1]}°N<br/>${title}: ${params.value[2]} ${unit}`
        },
      },
      grid: { left: 50, right: 60, top: 80, bottom: 40 },
      xAxis: {
        type: 'value',
        name: '经度 (°E)',
        nameLocation: 'middle',
        nameGap: 25,
        min: 118.5,
        max: 122.5,
        axisLabel: { color: '#8899aa' },
        axisLine: { lineStyle: { color: '#334455' } },
        splitLine: { lineStyle: { color: '#1a2a3a' } },
      },
      yAxis: {
        type: 'value',
        name: '纬度 (°N)',
        nameLocation: 'middle',
        nameGap: 35,
        min: 33.5,
        max: 36.5,
        axisLabel: { color: '#8899aa' },
        axisLine: { lineStyle: { color: '#334455' } },
        splitLine: { lineStyle: { color: '#1a2a3a' } },
      },
      visualMap: {
        min: layer === 'sst' ? 5 : 0,
        max: layer === 'sst' ? 30 : 60,
        calculable: true,
        orient: 'vertical',
        right: 8,
        top: 80,
        bottom: 40,
        textStyle: { color: '#c0c0c0' },
        inRange: {
          color: layer === 'sst'
            ? ['#313695', '#4575b4', '#74add1', '#abd9e9', '#fee090', '#fdae61', '#f46d43', '#d73027', '#a50026']
            : ['#2d4a22', '#3d6b2e', '#5a8f3d', '#7fb34d', '#a8d46a', '#d4e87c', '#f5e960', '#f4a840', '#e55c20', '#d73027'],
        },
      },
      series: [
        {
          name: title,
          type: 'heatmap',
          data: heatmapData,
          label: { show: false },
          emphasis: {
            itemStyle: {
              shadowBlur: 10,
              shadowColor: 'rgba(0, 0, 0, 0.5)',
            },
          },
        },
        {
          name: '养殖区',
          type: 'scatter',
          data: siteScatter,
          symbolSize: 12,
          itemStyle: {
            color: '#00ff88',
            borderColor: '#ffffff',
            borderWidth: 2,
            shadowBlur: 8,
            shadowColor: 'rgba(0,255,136,0.6)',
          },
          label: {
            show: true,
            formatter: '{b}',
            position: 'right',
            color: '#e0e0e0',
            fontSize: 11,
          },
          emphasis: {
            scale: 1.5,
            itemStyle: { color: '#ff6b6b' },
          },
        },
      ],
    }

    chartInstance.current.setOption(option, true)

    // 响应式
    const handleResize = () => chartInstance.current?.resize()
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [sstData, chlData, layer, summary])

  return (
    <div className="map-container">
      <div className="map-controls">
        <button
          className={`map-layer-btn ${layer === 'sst' ? 'active' : ''}`}
          onClick={() => setLayer('sst')}
        >
          🌡️ 海表温度
        </button>
        <button
          className={`map-layer-btn ${layer === 'chl' ? 'active' : ''}`}
          onClick={() => setLayer('chl')}
        >
          🦠 叶绿素浓度
        </button>
      </div>
      {loading && <div className="map-loading">加载地图数据...</div>}
      <div ref={chartRef} className="map-chart" />
    </div>
  )
}
