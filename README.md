# cx-mini-translate

一款轻量级 macOS 菜单栏翻译工具，支持文字翻译与截图 OCR 翻译，让你在不打断工作流的情况下快速完成中英互译。

## 核心功能

### 双翻译引擎
- **Gemini 引擎**：接入 Google Gemini API，适合复杂句式和长文本，翻译质量更高
- **系统引擎**：调用 macOS 原生翻译 API，无需 API Key，速度更快，更注重隐私

### 截图 OCR 翻译
按下 `Alt+S` 截取任意屏幕区域，自动提取文字（基于 macOS Vision 框架），并直接翻译输出，全程无需手动复制。

### 智能语言检测
自动识别输入语言（中文 / 英文），并选择对应的翻译方向，无需手动切换。

### 全局快捷键
| 快捷键 | 功能 |
|--------|------|
| `Alt+A` | 打开主翻译窗口 |
| `Alt+S` | 截图 OCR 翻译 |
| `Cmd+Enter` | 立即翻译当前输入 |

### 菜单栏集成
应用常驻系统菜单栏，不占用 Dock 空间，最小化时自动回收到托盘。

## 技术栈

- **Electron + Electron-Vite**：跨平台桌面应用框架
- **React + TypeScript**：渲染层 UI
- **Swift + Vision Framework**：原生 OCR 文字识别
- **Google Generative AI SDK**：Gemini API 接入
- **electron-store**：本地持久化配置存储

## 快速开始

### 环境要求
- macOS（需支持 Vision 框架及原生翻译 API）
- Node.js >= 18
- 如需使用 Gemini 引擎，需提供 Google Gemini API Key

### 安装依赖

```bash
npm install
```

### 开发模式

```bash
npm run dev
```

### 构建

```bash
npm run build
```

### 运行构建产物

```bash
npm start
```

## 配置

在设置窗口中填入 Gemini API Key 并选择翻译引擎即可。也可通过项目根目录的 `.env.local` 文件配置：

```env
VITE_GEMINI_API_KEY=your_api_key_here
```
