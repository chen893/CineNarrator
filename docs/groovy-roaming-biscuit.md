# CineNarrator MVP 开发计划 (M1-M5)

> **项目状态**: 空项目（仅有文档，无代码）
> **目标**: 从零搭建完整 MVP，实现电影解说视频生成功能
> **技术栈**: Tauri 2.0 + React 18 + TypeScript + LangChain.js

## 实施决策

| 决策项 | 选择 | 说明 |
|--------|------|------|
| TTS 提供商 | 仅 MiniMax | M4 只实现 MiniMax，后续扩展 Fish Audio |
| 测试策略 | 核心单元测试 | 为关键服务层编写测试（LLM/TTS/字幕解析） |
| 实现节奏 | 一次性完成 | 连续实现 M1-M5，最后统一测试 |

---

## 里程碑概览

| 里程碑 | 目标 | 核心交付 |
|--------|------|----------|
| M1 | 框架搭建 | 可运行空壳应用，设置页可配置 API |
| M2 | 素材导入 | 视频/字幕导入、预览、项目管理 |
| M3 | 脚本生成 | 场景分割、LLM 流式生成、脚本编辑 |
| M4 | 语音合成 | 声音克隆、TTS 合成、分段试听 |
| M5 | 视频导出 | 音画对齐、原声处理、最终导出 |

---

## M1: 框架搭建

### 任务清单

#### 1.1 项目初始化
- [ ] 使用 `npm create tauri-app@latest` 创建项目（React + TypeScript + Vite）
- [ ] 配置 TypeScript 5.0+ 严格模式
- [ ] 配置 ESLint + Prettier

##### ESLint + Prettier 配置说明

- ESLint 使用 ESLint 9 Flat Config，配置文件：`eslint.config.js`
- TypeScript/React 规则来自 `@typescript-eslint/*`、`eslint-plugin-react-hooks`、`eslint-plugin-react-refresh`
- Prettier 配置：`.prettierrc.json`，忽略文件：`.prettierignore`
- 安装/更新依赖：`npm install`（或 `pnpm i` / `yarn`）
- 常用命令：
  - `npm run lint` / `npm run lint:fix`
  - `npm run format` / `npm run format:check`

#### 1.2 UI 框架集成
- [ ] 安装配置 Tailwind CSS 3.0+
- [ ] 初始化 shadcn/ui 组件库
- [ ] 添加基础组件：Button, Input, Card, Dialog, Select, Tabs

#### 1.3 路由与布局
- [ ] 配置 React Router 6.0+
- [ ] 创建布局组件：AppLayout, Sidebar, Header
- [ ] 页面路由：`/`(首页)、`/setup`(引导)、`/settings`(设置)、`/project/:id/*`(工作区)

#### 1.4 状态管理
- [ ] 安装 Zustand 4.0+
- [ ] 创建 stores：settingsStore, projectStore, uiStore

#### 1.5 Tauri 插件配置
- [ ] 配置 `tauri.conf.json` 和 `capabilities/default.json`
- [ ] 安装插件：fs, dialog, store, shell, http, os, process

#### 1.6 设置页面
- [ ] LLM 配置表单（提供商、API Key、模型、端点）
- [ ] TTS 配置表单（提供商、API Key）
- [ ] FFmpeg 配置（路径检测、手动设置）
- [ ] "测试连接"功能

#### 1.7 安全存储
- [ ] Rust 端 API Key 加密存储（AES-256-GCM）
- [ ] 设备指纹派生密钥（PBKDF2）

#### 1.8 FFmpeg 检测
- [ ] Rust 端 `detect_ffmpeg` Command
- [ ] 检测 PATH 和常用位置

#### 1.9 首次启动引导
- [ ] 步骤式引导页面（欢迎→FFmpeg→LLM→TTS→完成）
- [ ] 合规与隐私声明确认

### 关键文件

```
src/
├── App.tsx                          # 根组件 + 路由
├── pages/
│   ├── Home/index.tsx               # 首页
│   ├── Setup/index.tsx              # 引导页面
│   └── Settings/index.tsx           # 设置页面
├── components/Layout/               # 布局组件
├── stores/
│   ├── settingsStore.ts
│   └── projectStore.ts
├── services/tauri/
│   ├── store.ts                     # Tauri Store 封装
│   └── ffmpeg.ts                    # FFmpeg 检测
└── types/settings.ts                # 配置类型定义

src-tauri/src/
├── commands/
│   ├── ffmpeg.rs                    # detect_ffmpeg
│   └── secure_storage.rs            # API Key 加密
├── tauri.conf.json
└── capabilities/default.json
```

### 验收标准
- [ ] 应用可正常启动
- [ ] 首次启动显示引导流程
- [ ] 设置页可配置 LLM/TTS/FFmpeg
- [ ] API Key 加密存储正常
- [ ] 测试连接功能正常

---

## M2: 素材导入

### 任务清单

#### 2.1 视频导入
- [ ] 文件选择对话框（MP4/MKV/AVI/MOV）
- [ ] 拖拽导入支持
- [ ] Rust 端 `probe_video` Command（调用 ffprobe）
- [ ] 返回 VideoAsset（时长、分辨率、帧率、编码）

#### 2.2 视频播放器
- [ ] 集成 Plyr（`plyr-react`）
- [ ] 封装 VideoPlayer 组件
- [ ] 播放控制、进度条、跳转

#### 2.3 字幕导入
- [ ] 文件选择（SRT/VTT）
- [ ] 编码检测（`jschardet`）
- [ ] 支持 UTF-8/GBK/GB2312

#### 2.4 字幕解析
- [ ] SRT 解析器（使用 `subtitle` 库）
- [ ] 返回 SubtitleEntry[]（id, startTime, endTime, text）

#### 2.5 素材预览页面
- [ ] Import 页面布局（左视频、右字幕列表）
- [ ] 字幕与视频同步高亮
- [ ] 点击字幕跳转

#### 2.6 项目管理
- [ ] Rust 端 CRUD Commands：create/list/load/save/delete_project
- [ ] 项目目录结构（workDir, temp/, output/）
- [ ] 自动保存（60s 间隔）

#### 2.7 首页项目列表
- [ ] 项目卡片展示
- [ ] 创建/打开/删除项目

### 关键文件

```
src/
├── pages/
│   ├── Home/
│   │   ├── ProjectCard.tsx
│   │   └── CreateProjectDialog.tsx
│   └── Project/
│       ├── index.tsx                # 工作区容器
│       ├── WorkflowNav.tsx          # 步骤导航
│       └── Import/index.tsx         # 素材导入页
├── components/
│   ├── VideoPlayer/index.tsx
│   └── SubtitleList/index.tsx
├── services/
│   ├── tauri/project.ts
│   └── subtitle/srt.ts
├── hooks/
│   ├── useProject.ts
│   └── useAutoSave.ts
└── types/
    ├── project.ts
    └── subtitle.ts

src-tauri/src/commands/
├── ffmpeg.rs                        # probe_video
└── project.rs                       # 项目 CRUD
```

### 验收标准
- [ ] 可导入视频并显示信息
- [ ] 视频播放器正常工作
- [ ] 可导入 SRT 字幕
- [ ] 字幕解析正确
- [ ] 字幕与视频同步
- [ ] 项目 CRUD 正常
- [ ] 自动保存正常

---

## M3: 脚本生成

### 任务清单

#### 3.1 LangChain.js 集成
- [ ] 安装依赖：langchain, @langchain/openai, @langchain/anthropic
- [ ] 实现 LLM 工厂（createChatModel）
- [ ] 支持 OpenAI/Anthropic/Deepseek

#### 3.2 场景分割
- [ ] Gap-Based 分割算法
- [ ] 参数：gapThreshold(4s), minScene(20s), maxScene(180s)
- [ ] 时长约束后处理
- [ ] 置信度计算

#### 3.3 场景分析页面
- [ ] Analysis 页面
- [ ] 时间轴视图展示分割结果
- [ ] 手动调整：拖拽边界、合并、拆分

#### 3.4 Prompt 模板
- [ ] 4 种风格：first_person, narrator, commentary, documentary
- [ ] 提供商适配器（Anthropic 偏好 XML 标签）

#### 3.5 脚本生成服务
- [ ] `generateSceneScript` 函数
- [ ] 流式输出（LangChain stream）
- [ ] 分段生成、单段重生成

#### 3.6 脚本编辑器
- [ ] Script 页面
- [ ] 段落列表（时间、字数、预估时长）
- [ ] 富文本编辑
- [ ] 撤销/重做（Ctrl+Z/Y）

#### 3.7 时间轴对齐
- [ ] 预估时长（220 字/分钟）
- [ ] 超限警告（>120%）
- [ ] 偏移微调（offsetMs）

### 关键文件

```
src/
├── pages/Project/
│   ├── Analysis/index.tsx           # 场景分析
│   └── Script/index.tsx             # 脚本编辑
├── services/llm/
│   ├── factory.ts                   # LLM 工厂
│   ├── prompts/templates.ts         # Prompt 模板
│   └── chains/scriptChain.ts        # 脚本生成
├── hooks/
│   ├── useLLM.ts
│   └── useSceneSegmentation.ts
├── lib/segmentation.ts              # 分割算法
└── types/
    ├── script.ts
    └── scene.ts
```

### 验收标准
- [ ] 字幕自动分割为场景
- [ ] 支持手动调整场景
- [ ] 可选择解说风格
- [ ] LLM 流式生成正常
- [ ] 脚本可编辑保存
- [ ] 撤销/重做正常

---

## M4: 语音合成

### 任务清单

#### 4.1 音频提取
- [ ] Rust 端 `extract_audio_clip` Command
- [ ] FFmpeg 提取指定时间段音频

#### 4.2 TTS 服务抽象
- [ ] TTSProvider 接口
- [ ] TTS 工厂（createTTSProvider）

#### 4.3 MiniMax TTS
- [ ] MiniMaxTTS 类
- [ ] WebSocket 流式合成
- [ ] 声音克隆 API
- [ ] 预设音色列表

#### 4.4 声音克隆流程
- [ ] 参考音频选择（视频提取/本地文件）
- [ ] 参考文本输入
- [ ] 克隆 API 调用
- [ ] 试听验证

#### 4.6 Voice 页面
- [ ] 音色选择（预设/克隆）
- [ ] 参数调节（语速、音调、音量）
- [ ] 克隆入口

#### 4.7 TTS 合成
- [ ] 批量合成（按段落）
- [ ] 流式接收
- [ ] 进度显示
- [ ] 状态管理（idle/processing/paused/completed/error）
- [ ] 断点续传

#### 4.8 分段试听
- [ ] 单段试听
- [ ] 与视频同步
- [ ] 缓存机制

#### 4.9 音色库
- [ ] 保存克隆音色
- [ ] 音色列表管理

### 关键文件

```
src/
├── pages/Project/Voice/
│   ├── index.tsx
│   ├── VoiceSelector.tsx
│   ├── VoiceClonePanel.tsx
│   └── SynthesisProgress.tsx
├── services/tts/
│   ├── index.ts                     # 工厂
│   ├── types.ts                     # 接口
│   └── providers/
│       ├── minimax.ts
│       └── fishAudio.ts
├── hooks/useTTS.ts
└── stores/synthesisStore.ts

src-tauri/src/commands/
└── ffmpeg.rs                        # extract_audio_clip
```

### 验收标准
- [ ] 可提取音频片段
- [ ] 预设音色 TTS 正常
- [ ] 声音克隆正常
- [ ] 批量合成正常
- [ ] 进度显示正常
- [ ] 断点续传正常
- [ ] 分段试听正常

---

## M5: 视频导出

### 任务清单

#### 5.1 导出预检
- [ ] 检查脚本完整
- [ ] 检查 TTS 音频
- [ ] 检查磁盘空间
- [ ] 检查 FFmpeg

#### 5.2 音频拼接
- [ ] 时间轴排列算法
- [ ] 时长调整（语速 0.8-1.25）
- [ ] 静音填充
- [ ] FFmpeg concat

#### 5.3 原声处理
- [ ] mute - 完全静音
- [ ] reduce - 降低音量
- [ ] keep_bgm - 保留背景音乐（P2）

#### 5.4 视频合成
- [ ] Rust 端 `merge_audio_video` Command
- [ ] 分辨率选择（1080p/720p/480p）
- [ ] 质量选择

#### 5.5 导出进度
- [ ] 解析 FFmpeg stderr `time=`
- [ ] 实时进度更新
- [ ] 支持取消

#### 5.6 Export 页面
- [ ] 导出配置表单
- [ ] 全局偏移滑块（±2000ms）
- [ ] 进度显示
- [ ] 完成后打开文件夹

### 关键文件

```
src/
├── pages/Project/Export/
│   ├── index.tsx
│   ├── ExportConfig.tsx
│   ├── PreExportCheck.tsx
│   └── ExportProgress.tsx
├── services/export/
│   ├── audioMerge.ts
│   ├── videoExport.ts
│   └── progressParser.ts
└── hooks/useExport.ts

src-tauri/src/commands/
└── ffmpeg.rs                        # merge_audio_video
```

### FFmpeg 核心命令

```bash
# 音频拼接
ffmpeg -f concat -safe 0 -i list.txt -c copy narration.mp3

# 最终合成
ffmpeg -i video.mp4 -i narration.mp3 \
       -filter_complex "[0:a]volume=0.3[bg];[bg][1:a]amix=inputs=2[a]" \
       -map 0:v -map "[a]" \
       -c:v libx264 -preset medium -crf 23 \
       -c:a aac -b:a 192k \
       output.mp4
```

### 验收标准
- [ ] 预检正常
- [ ] 配置选项正常
- [ ] 进度显示正常
- [ ] 可取消导出
- [ ] 音画对齐正确
- [ ] 导出视频可播放

---

## 依赖关系

```
M1 框架搭建 → M2 素材导入 → M3 脚本生成 → M4 语音合成 → M5 视频导出
```

---

## 技术栈版本

| 技术 | 版本 |
|------|------|
| Tauri | 2.0+ |
| React | 18+ |
| TypeScript | 5.0+ |
| Vite | 5.0+ |
| Zustand | 4.0+ |
| shadcn/ui | latest |
| Tailwind CSS | 3.0+ |
| LangChain.js | 0.3+ |
| Plyr | 3.0+ |
| FFmpeg | 6.0+ |

---

## 关键实现文件（跨里程碑）

1. **src-tauri/src/commands/ffmpeg.rs** - FFmpeg 命令（M1-M5）
2. **src/services/llm/factory.ts** - LLM 工厂（M3）
3. **src/services/tts/providers/minimax.ts** - TTS 集成（M4）
4. **src/stores/projectStore.ts** - 项目状态（全程）
5. **src/lib/segmentation.ts** - 场景分割（M3）

---

## 测试策略

### 需要测试的核心模块

| 模块 | 文件 | 测试内容 |
|------|------|----------|
| 字幕解析 | `services/subtitle/srt.ts` | SRT 格式解析、编码处理 |
| 场景分割 | `lib/segmentation.ts` | Gap-Based 算法、边界条件 |
| LLM 工厂 | `services/llm/factory.ts` | 多提供商创建、配置验证 |
| TTS 服务 | `services/tts/providers/minimax.ts` | API 调用、错误处理 |
| 时间工具 | `lib/time.ts` | 时间格式转换 |

### 测试框架

- **Vitest** - 单元测试框架（与 Vite 集成）
- **测试目录**: `src/__tests__/`

---

## 实施顺序

```
M1 → M2 → M3 → M4 → M5 → 测试 → 调试
```

一次性完成所有里程碑，最后统一进行功能测试和问题修复。
