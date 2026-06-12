# 🌊 海洋雷达监测系统 — 连云港海域

面向 **远海养殖** 的海洋环境综合监测桌面应用，覆盖连云港海域 (34°N–36°N, 119°E–122°E)。

## 监测指标

| 指标 | 说明 | 数据源 |
|------|------|--------|
| 🌡️ **SST** 海表温度 | 影响鱼类生长速度和溶氧量 | NOAA OISST / CMEMS |
| 🧂 **SSS** 海表盐度 | 影响养殖品种渗透压适应 | CMEMS / SMOS |
| 🦠 **Chl-a** 叶绿素 | 藻华(赤潮/绿潮)早期预警 | NASA OceanColor / CMEMS |

## 核心功能

- **实时仪表盘** — SST/SSS/Chl-a 四指标概览 + 养殖区点位监测 + 异常检测
- **海域热力图** — ECharts 地图展示 SST/Chl-a 空间分布，可切换图层
- **时序趋势分析** — 7/14/30 天 SST、SSS、Chl-a 趋势折线图
- **藻华智能预警** — 四级风险评级（正常/关注/警告/严重）+ 面积估算 + 趋势判定
- **告警中心** — 养殖区安全告警 + 分类筛选

## 技术栈

```
Electron 桌面壳
 ├── React 18 + TypeScript + Vite
 ├── ECharts 5 (地图热力图 / 时序图表)
 └── Python FastAPI 后端 (localhost:8000)
      ├── 卫星数据获取与处理
      ├── 藻华检测算法
      └── 异常检测引擎
```

## 快速启动

### 1. 安装 Python 依赖

```bash
cd backend
pip install -r requirements.txt
```

### 2. 启动 Python 后端

```bash
cd backend
python main.py
# 后端运行在 http://127.0.0.1:8000
```

### 3. 安装前端依赖

```bash
cd frontend
npm install
```

### 4. 启动开发模式

```bash
# 方式 A: 纯 Web 模式（浏览器访问）
cd frontend
npm run dev
# 打开 http://localhost:5173

# 方式 B: Electron 桌面模式
cd frontend
npm run electron:dev
```

## API 接口概览

| 端点 | 说明 |
|------|------|
| `GET /api/summary` | 仪表盘总览数据 |
| `GET /api/sst/current` | 最新 SST 数据 + 异常检测 |
| `GET /api/sst/timeseries?days=7` | SST 时间序列 |
| `GET /api/sss/current` | 最新 SSS 数据 |
| `GET /api/chl/current` | 最新 Chl-a + 藻华风险 |
| `GET /api/chl/alerts` | 藻华告警列表 |
| `GET /api/aquaculture-sites` | 养殖区点位信息 |

## 藻华判定逻辑

```
Chl-a 浓度分级:
  🟢 正常     < 10 mg/m³
  🟡 关注    10–20 mg/m³
  🟠 警告    20–50 mg/m³
  🔴 严重     > 50 mg/m³

趋势增强: 连续 3 天上升 + 日均增长率 > 15% → 升级预警
面积估算: 超标网格占比 × 海域总面积
```

## 项目结构

```
marine-radar/
├── backend/              # Python 后端
│   ├── main.py           # FastAPI 入口
│   ├── config.py         # 海域/阈值配置
│   ├── data/             # 数据获取模块
│   ├── analysis/         # 分析引擎
│   └── routes/           # API 路由
├── frontend/             # Electron + React
│   ├── electron/         # Electron 主进程
│   └── src/
│       ├── components/   # UI 组件
│       ├── services/     # API 调用
│       └── styles/       # 样式
└── README.md
```

## 后续扩展

- [ ] 接入真实 CMEMS/NOAA 数据源 API Key
- [ ] 养殖区自定义标注与增删
- [ ] 历史数据回放与对比
- [ ] 报告自动生成（PDF/Excel）
- [ ] 短信/邮件藻华告警推送
- [ ] 多海域切换（扩展到全国沿海）
