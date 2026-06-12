@echo off
echo ========================================
echo   海洋雷达监测系统 — 连云港海域
echo ========================================
echo.

REM 启动 Python 后端
echo [1/2] 启动 Python 后端...
start "Marine Radar Backend" cmd /k "cd /d %~dp0backend && python main.py"

REM 等待后端启动
timeout /t 3 /nobreak >nul

REM 启动前端
echo [2/2] 启动前端开发服务器...
cd /d %~dp0frontend
call npm run dev
