# 海洋雷达监测系统 — CLAUDE.md

> 连云港海域 SST/SSS/Chl-a 监测与藻华预警桌面应用

## 技术栈

```
Electron 桌面壳
 ├── React 18 + TypeScript + Vite
 ├── ECharts 5 (scatter 热力图 / 折线图)
 └── Python FastAPI 后端 (localhost:8000)
      ├── 卫星数据获取与处理
      ├── 藻华检测算法
      └── 异常检测引擎
```

## 启动命令

```bash
# 后端 (终端1)
cd backend
python -m uvicorn main:app --host 127.0.0.1 --port 8000

# 前端 Web 模式 (终端2)
cd frontend
npm run dev:web                    # → http://localhost:5173

# 前端 Electron 桌面模式 (需先修复 electron 二进制)
npm run dev:electron
```

## 项目结构

```
marine-radar/
├── backend/                       # Python FastAPI 后端
│   ├── main.py                    # 入口 + /api/summary + CORS
│   ├── config.py                  # 海域边界、藻华阈值、养殖区点位
│   ├── data/
│   │   ├── fetcher_sst.py         # SST (NOAA OISST → 模拟回退)
│   │   ├── fetcher_sss.py         # SSS (CMEMS → 模拟回退)
│   │   └── fetcher_chl.py         # Chl-a (NASA OceanColor → 模拟回退)
│   ├── analysis/
│   │   ├── algal_bloom.py         # 藻华检测 (4级风险 + 面积 + 趋势)
│   │   └── anomaly.py             # SST/SSS 异常检测 (气候态对比)
│   └── routes/                    # REST API 路由
│       ├── sst_routes.py          # /api/sst/*
│       ├── sss_routes.py          # /api/sss/*
│       └── chl_routes.py          # /api/chl/*
├── frontend/
│   ├── src/
│   │   ├── App.tsx                # 主框架 + 5 标签页导航
│   │   ├── types.ts               # TypeScript 类型定义
│   │   ├── services/api.ts        # API 调用 (axios-free fetch)
│   │   ├── components/
│   │   │   ├── ErrorBoundary.tsx   # 错误边界 (防白屏)
│   │   │   ├── Dashboard.tsx       # 4 指标卡片 + 告警迷你列表
│   │   │   ├── MapView.tsx         # ECharts scatter 热力图 (SST/Chl-a 可切换)
│   │   │   ├── SSTChart.tsx        # SST 趋势折线图 (7/14/30天)
│   │   │   ├── SSSChart.tsx        # SSS 趋势折线图
│   │   │   ├── AlgalBloomPanel.tsx # 藻华风险面板 + Chl-a 柱状图 + 阈值线
│   │   │   └── AlertPanel.tsx       # 告警中心 (按严重程度筛选)
│   │   └── styles/index.css       # 海洋科技深色主题
│   ├── electron/                  # Electron 主进程 + preload
│   ├── vite.config.ts             # Electron 模式 (含 electron 插件)
│   ├── vite.web.config.ts         # Web-only 模式 (无 electron 插件)
│   └── .npmrc                     # 国内 npm 镜像源
└── start.bat                      # 一键启动脚本
```

## API 端点

| 端点 | 说明 |
|------|------|
| `GET /api/health` | 健康检查 |
| `GET /api/summary` | 仪表盘总览 (SST/SSS/Chl-a + 告警) |
| `GET /api/sst/current` | 最新 SST 数据 + 养殖区点位 + 异常检测 |
| `GET /api/sst/timeseries?days=7` | SST 时间序列 |
| `GET /api/sst/climatology` | SST 月气候态 |
| `GET /api/sss/current` | 最新 SSS 数据 |
| `GET /api/sss/timeseries?days=7` | SSS 时间序列 |
| `GET /api/sss/climatology` | SSS 月气候态 |
| `GET /api/chl/current` | 最新 Chl-a + 藻华面积 |
| `GET /api/chl/timeseries?days=7` | Chl-a 时间序列 + 趋势 |
| `GET /api/chl/alerts` | 藻华告警列表 |
| `GET /api/aquaculture-sites` | 养殖区点位 |

## 关键环境信息

- **平台**: Windows 11, MinGW bash, Python via miniconda3
- **Node.js**: v24.16.0 / npm 11.13.0
- **编码问题**: Windows 终端 GBK → Python print emoji 会报错 (main.py lifespan 已 try/except 处理)

## 已知问题与注意事项

1. **Electron 二进制安装** — 需用国内镜像 + 手动解压 zip (extract-zip 解压不完整)
   ```bash
   export ELECTRON_MIRROR="https://npmmirror.com/mirrors/electron/"
   npm install electron@28.0.0
   # 如果 DLL 缺失，手动 unzip 覆盖 dist/ 目录
   ```
2. **ECharts 5 heatmap** — `type: 'heatmap'` 要求 x/y 轴为 `category`，不能用于经纬度数值坐标。已改用 `type: 'scatter'` + `visualMap` 模拟热力图
3. **数据源** — 目前全部使用模拟数据 (NOAA/CMEMS API 需自行填入 Key)，模拟数据基于连云港气候统计特征生成
4. **API_BASE** — `api.ts` 中硬编码为 `http://127.0.0.1:8000`，Electron 模式下直接访问，Web 模式下走 Vite proxy

## 开发约定

- Python 导入使用绝对导入 (`from data.fetcher_sst import ...` 而非相对导入)
- React 组件使用函数式组件 + hooks
- ECharts 使用 `'dark'` 主题初始化, 背景色 `#0a1628`
- 所有 API 调用通过 `services/api.ts` 统一封装
