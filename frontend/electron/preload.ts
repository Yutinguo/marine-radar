/**
 * Electron 预加载脚本
 * 安全地暴露 IPC 通信接口给渲染进程
 */

import { contextBridge, ipcRenderer } from 'electron'

contextBridge.exposeInMainWorld('electronAPI', {
  // 发送通知
  sendNotification: (title: string, body: string) => {
    ipcRenderer.send('notification', { title, body })
  },
  // 获取应用配置
  getConfig: () => ipcRenderer.invoke('get-config'),
  // 后端健康检查
  checkBackend: () => ipcRenderer.invoke('check-backend'),
})
