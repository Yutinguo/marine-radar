/**
 * Electron 主进程
 * 管理窗口创建、Python 后端生命周期、系统托盘
 */

import { app, BrowserWindow, Tray, Menu, nativeImage, Notification } from 'electron'
import { spawn, ChildProcess } from 'child_process'
import path from 'path'

let mainWindow: BrowserWindow | null = null
let tray: Tray | null = null
let pythonProcess: ChildProcess | null = null

// Python 后端路径
const PYTHON_BACKEND = path.join(__dirname, '..', '..', 'backend')
const PYTHON_ENTRY = path.join(PYTHON_BACKEND, 'main.py')

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1024,
    minHeight: 700,
    title: '🌊 海洋雷达监测系统 — 连云港海域',
    icon: path.join(__dirname, '..', 'public', 'icon.png'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
    frame: true,
    backgroundColor: '#0a1628',
    show: false,
  })

  // 准备好了再显示，避免白屏
  mainWindow.once('ready-to-show', () => {
    mainWindow?.show()
  })

  // 开发模式加载 Vite 开发服务器
  if (process.env.VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL)
  } else {
    mainWindow.loadFile(path.join(__dirname, '..', 'dist', 'index.html'))
  }

  mainWindow.on('closed', () => {
    mainWindow = null
  })
}

function startPythonBackend() {
  const pythonCmd = process.platform === 'win32' ? 'python' : 'python3'

  try {
    pythonProcess = spawn(pythonCmd, ['-m', 'uvicorn', 'main:app', '--host', '127.0.0.1', '--port', '8000'], {
      cwd: PYTHON_BACKEND,
      stdio: ['pipe', 'pipe', 'pipe'],
      env: { ...process.env, PYTHONUNBUFFERED: '1' },
    })

    pythonProcess.stdout?.on('data', (data: Buffer) => {
      console.log(`[Python Backend] ${data.toString().trim()}`)
    })

    pythonProcess.stderr?.on('data', (data: Buffer) => {
      console.error(`[Python Backend Error] ${data.toString().trim()}`)
    })

    pythonProcess.on('close', (code: number | null) => {
      console.log(`[Python Backend] 进程退出，退出码: ${code}`)
    })

    console.log('[Electron] Python 后端已启动')
  } catch (err) {
    console.error('[Electron] 无法启动 Python 后端:', err)
  }
}

function stopPythonBackend() {
  if (pythonProcess) {
    pythonProcess.kill()
    pythonProcess = null
    console.log('[Electron] Python 后端已停止')
  }
}

function createTray() {
  // 系统托盘 — 简单菜单
  const trayIcon = nativeImage.createEmpty()
  tray = new Tray(trayIcon)

  const contextMenu = Menu.buildFromTemplate([
    {
      label: '显示主窗口',
      click: () => {
        mainWindow?.show()
        mainWindow?.focus()
      },
    },
    { type: 'separator' },
    {
      label: '退出',
      click: () => {
        app.quit()
      },
    },
  ])

  tray.setToolTip('海洋雷达监测系统')
  tray.setContextMenu(contextMenu)

  tray.on('click', () => {
    mainWindow?.show()
    mainWindow?.focus()
  })
}

// 应用就绪
app.whenReady().then(() => {
  startPythonBackend()
  createWindow()
  createTray()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow()
    } else {
      mainWindow?.show()
    }
  })
})

// 所有窗口关闭
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})

// 退出前清理
app.on('before-quit', () => {
  stopPythonBackend()
})
