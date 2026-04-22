import { Tray, Menu, nativeImage, BrowserWindow, app } from 'electron'
import { join } from 'path'
import { showMainWindow } from './index'

let tray: Tray | null = null

export function setupTray(mainWindow: BrowserWindow, settingsWindow: BrowserWindow): void {
  const iconPath = join(__dirname, '../../resources/trayTemplate.png')
  const icon = nativeImage.createFromPath(iconPath).resize({ width: 16, height: 16 })
  tray = new Tray(icon)
  tray.setToolTip('translateBar')

  tray.setContextMenu(Menu.buildFromTemplate([
    {
      label: '打开翻译窗口',
      accelerator: 'Alt+A',
      click: () => { showMainWindow(true) }
    },
    {
      label: '设置',
      click: () => { settingsWindow.show(); settingsWindow.focus() }
    },
    { type: 'separator' },
    {
      label: '退出 translateBar',
      click: () => { tray?.destroy(); app.quit() }
    }
  ]))

  tray.on('click', () => { showMainWindow(true) })
}
