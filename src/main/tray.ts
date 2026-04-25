import { Tray, Menu, nativeImage, BrowserWindow, app } from 'electron'
import { readFileSync } from 'fs'
import { join } from 'path'

let tray: Tray | null = null

function resolveTrayIconPaths() {
  return {
    base: join(__dirname, '../../resources/16.png'),
    retina: join(__dirname, '../../resources/32.png')
  }
}

function createTrayIcon() {
  const { base, retina } = resolveTrayIconPaths()
  const image = nativeImage.createFromPath(base)

  image.addRepresentation({
    scaleFactor: 2,
    width: 16,
    height: 16,
    buffer: readFileSync(retina)
  })

  image.setTemplateImage(true)
  return image
}

export function setupTray(
  mainWindow: BrowserWindow,
  settingsWindow: BrowserWindow,
  onOpenMainWindow: () => void
): void {
  tray = new Tray(createTrayIcon())
  tray.setToolTip('translateBar')

  tray.setContextMenu(Menu.buildFromTemplate([
    {
      label: '打开翻译窗口',
      accelerator: 'Alt+A',
      click: onOpenMainWindow
    },
    {
      label: '设置',
      click: () => { settingsWindow.show(); settingsWindow.focus() }
    },
    { type: 'separator' },
    {
      label: '退出 translateBar',
      click: () => { destroyTray(); app.quit() }
    }
  ]))
}

export function refreshTrayIcon(): void {
  tray?.setImage(createTrayIcon())
}

export function destroyTray(): void {
  tray?.destroy()
  tray = null
}
