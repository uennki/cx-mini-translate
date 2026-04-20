# translateBar — 设计文档

**日期：** 2026-04-20  
**状态：** 已批准

---

## 概述

translateBar 是一个 macOS 菜单栏翻译工具，支持三种翻译模式：划词翻译、输入框翻译、截图 OCR 翻译。翻译引擎使用 Gemini API（含 Vision 能力），界面常驻菜单栏并支持快捷键唤出。

---

## 功能范围（MVP）

### 包含
- 菜单栏图标，点击打开主翻译窗口
- **输入框翻译**：主窗口输入文字，展示翻译结果
- **划词翻译**：选中文字后按 `⌥Space`，读取剪贴板，气泡窗口显示结果
- **截图 OCR 翻译**：按 `⌘⇧S` 触发系统截图，图片发送 Gemini Vision 一步完成识别+翻译
- **设置页**：填写 Gemini API Key、设置默认目标语言
- 源语言自动检测（由 Gemini 判断）

### 暂不做
- 翻译历史记录
- 多引擎切换
- 自定义快捷键
- 悬停自动翻译

---

## 架构

### 整体结构

```
translateBar (Electron App)
├── main process (Node.js)
│   ├── 菜单栏图标 & 托盘管理
│   ├── 全局快捷键注册
│   ├── 剪贴板读取
│   ├── 截图触发
│   └── Gemini API 调用
└── renderer process (React)
    ├── 翻译气泡窗口（划词结果）
    ├── 主翻译窗口（输入框模式）
    └── 设置窗口
```

### 三种模式触发流程

| 模式 | 快捷键 | 流程 |
|------|--------|------|
| 划词翻译 | `⌥Space` | 读剪贴板 → Gemini → 气泡窗口（鼠标附近） |
| 输入框翻译 | 菜单栏点击 或 `⌘⇧T` | 打开主窗口 → 输入 → Gemini → 结果展示 |
| OCR 截图翻译 | `⌘⇧S` | 调系统 screencapture → 图片发 Gemini Vision → 结果展示 |

### 数据流（以划词翻译为例）

```
用户按 ⌥Space
  → shortcuts.ts 捕获
  → clipboard.ts 读取剪贴板文字
  → gemini.ts 调用 Gemini API
  → IPC 发送结果到 bubble renderer
  → 气泡窗口在鼠标位置附近弹出显示结果
```

### 窗口策略

- **气泡窗口**：无边框、置顶、鼠标移走后自动消失（约 3s 超时）
- **主窗口**：标准窗口，可最小化，显示输入框和翻译结果
- **设置窗口**：独立小窗口

---

## 文件结构

```
translateBar/
├── src/
│   ├── main/
│   │   ├── index.ts          # Electron 入口，窗口管理
│   │   ├── tray.ts           # 菜单栏图标与菜单
│   │   ├── shortcuts.ts      # 全局快捷键注册
│   │   ├── clipboard.ts      # 剪贴板读取
│   │   ├── screenshot.ts     # 调用 screencapture 触发截图
│   │   └── gemini.ts         # Gemini API 封装（文本+Vision）
│   ├── renderer/
│   │   ├── bubble/           # 划词气泡窗口 React 页面
│   │   ├── main-window/      # 主翻译窗口 React 页面
│   │   └── settings/         # 设置窗口 React 页面
│   └── shared/
│       └── types.ts          # 共享类型定义（IPC 消息类型等）
├── package.json
└── electron.vite.config.ts   # electron-vite 构建配置
```

---

## 技术栈

| 用途 | 技术 |
|------|------|
| 应用框架 | Electron |
| UI | React + TypeScript |
| 构建工具 | electron-vite |
| 配置存储 | electron-store（API Key、目标语言） |
| 翻译引擎 | Gemini API（`gemini-2.0-flash`） |
| OCR | Gemini Vision API（截图直接识别+翻译） |
| 截图 | macOS `screencapture` 命令行工具 |

---

## 错误处理

- API Key 未配置：弹出提示引导进入设置页
- Gemini API 请求失败：气泡/主窗口显示错误信息，不崩溃
- 剪贴板为空：静默忽略，不触发翻译
- 截图取消：用户取消截图时静默忽略

---

## 权限要求

- 辅助功能权限：**不需要**（使用剪贴板方案）
- 屏幕录制权限：截图功能需要（macOS 会自动弹出授权对话框）
- 网络权限：调用 Gemini API

