import { Tray, Menu, nativeImage, BrowserWindow } from 'electron'
import { join } from 'path'

let tray: Tray | null = null

export function setupTray(mainWindow: BrowserWindow, settingsWindow: BrowserWindow): void {
  const iconPath = join(__dirname, '../../resources/trayTemplate.png')
  const icon = nativeImage.createFromPath(iconPath).resize({ width: 16, height: 16 })
  tray = new Tray(icon)
  tray.setToolTip('translateBar')

  tray.setContextMenu(Menu.buildFromTemplate([
    {
      label: '打开翻译窗口',
      accelerator: 'CmdOrCtrl+Shift+T',
      click: () => { mainWindow.show(); mainWindow.focus() }
    },
    {
      label: '设置',
      click: () => { settingsWindow.show(); settingsWindow.focus() }
    },
    { type: 'separator' },
    {
      label: '退出 translateBar',
      click: () => { tray?.destroy(); process.exit(0) }
    }
  ]))

  tray.on('click', () => { mainWindow.show(); mainWindow.focus() })
}
