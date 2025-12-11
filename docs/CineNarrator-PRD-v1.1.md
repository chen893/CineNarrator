# CineNarrator 产品需求文档

> **版本**: v1.1.0
> **项目名称**: CineNarrator
> **技术栈**: Tauri 2.0 + React + TypeScript + LangChain.js
> **更新日期**: 2024-12
> **状态**: 评审通过

---

## 目录

1. [产品概述](#一产品概述)
2. [系统架构](#二系统架构)
3. [功能规格](#三功能规格)
4. [数据模型](#四数据模型)
5. [接口设计](#五接口设计)
6. [用户界面](#六用户界面)
7. [非功能性需求](#七非功能性需求)
8. [开发规划](#八开发规划)
9. [风险管理](#九风险管理)
10. [附录](#十附录)

---

## 一、产品概述

### 1.1 产品定位

CineNarrator 是一款**本地运行、开源免费**的 AI 电影解说视频生成工具。

**核心差异化**: 通过声音克隆技术，让电影主角"亲自"为观众讲述故事，打造"主角跨越时空与你对话"的沉浸式体验。

```
┌─────────────────────────────────────────────────────────────┐
│                      价值对比                                │
├─────────────────────────────────────────────────────────────┤
│  传统解说：第三方旁白 + 画面    →  观众被动接收信息          │
│  CineNarrator：主角声音 + 第一人称叙事  →  沉浸式体验       │
└─────────────────────────────────────────────────────────────┘
```

### 1.2 目标用户

| 用户类型 | 场景 | 痛点 | 解决方案 |
|----------|------|------|----------|
| 影视解说 UP 主 | 批量生产解说视频 | 剪辑耗时、同质化严重 | 自动化生成 + 声音克隆差异化 |
| 个人创作者 | 业余爱好 | 专业工具门槛高 | 向导式操作、一键生成 |
| 影视爱好者 | 个人收藏 | 缺乏技术能力 | 全自动流程 |

### 1.3 核心工作流

```
┌────────┐    ┌────────┐    ┌────────┐    ┌────────┐    ┌────────┐
│  导入  │ →  │  分析  │ →  │  脚本  │ →  │  声音  │ →  │  导出  │
│ 素材   │    │ 剧情   │    │ 生成   │    │ 合成   │    │ 视频   │
└────────┘    └────────┘    └────────┘    └────────┘    └────────┘
     │             │             │             │             │
  视频+字幕    LLM分析      编辑脚本     声音克隆      音画合成
                场景           ↓          TTS            ↓
                             时间轴                    最终视频
```

### 1.4 合规与伦理约束

CineNarrator 涉及影视内容再创作与声音克隆能力，必须在合法、合规、尊重原作与个人权益的前提下使用。

**使用边界**:
- 仅在用户已获得影视内容与声音样本授权，或属于合理使用/学习研究的场景下使用。
- 禁止将声音克隆用于冒充、诽谤、诈骗、政治宣传等任何违法用途。
- 禁止在未获得授权的情况下克隆真实演员、公众人物或在世人物的声音用于公开发布。
- 用户对导出内容的版权与合规性承担最终责任。

**产品侧强制约束 (P0)**:
| ID | 需求 | 描述 | 验收标准 |
|----|------|------|----------|
| A7 | 合规确认 | 首次启动及首次使用云端 LLM/TTS/声音克隆/导出前展示《使用条款与隐私声明》并要求确认 | 未确认不可继续对应功能；设置页可查看条款 |
| A8 | 导出声明 | 导出视频时可选添加水印/片尾声明，提示“AI 生成解说，用户保证授权” | 勾选后导出结果含声明 |
| A9 | 反馈通道 | 设置页提供 GitHub Issues/邮箱链接，用于合规/侵权反馈 | 设置页可访问 |

### 1.5 隐私与数据流边界

本产品默认本地处理视频，但在使用云端 LLM/TTS/克隆时会向第三方服务发送必要数据。需对用户明确数据流向与可控范围。

**数据流说明**:
- 本地：视频文件、字幕文件、分割后的场景、项目 JSON、导出视频。
- 云端：
  - LLM：发送字幕文本、场景摘要与 Prompt（不发送视频/音频）。
  - TTS：发送解说文本与所选音色 ID。
  - 声音克隆：上传用户选取的参考人声音频片段与对应文本（不自动上传整段视频）。

**隐私产品要求**:
- 第一次使用任何云端能力时需单独提示上传内容与风险，并允许用户拒绝。
- 提供无克隆模式（仅预设音色或本地 Edge TTS）作为隐私回退方案（P1）。
- 设置页提供“一键清理敏感数据”（API Key/缓存/音色库/临时音频片段）入口（P1）。

---

## 二、系统架构

### 2.1 整体架构图

```
┌─────────────────────────────────────────────────────────────────────┐
│                          CineNarrator                               │
├─────────────────────────────────────────────────────────────────────┤
│                                                                     │
│  ┌───────────────────────────────────────────────────────────────┐  │
│  │                   Renderer Process (React)                     │  │
│  │                                                               │  │
│  │  ┌─────────┐ ┌─────────┐ ┌─────────┐ ┌─────────┐ ┌─────────┐ │  │
│  │  │  首页   │ │  导入   │ │  脚本   │ │  声音   │ │  设置   │ │  │
│  │  │ 项目列表│ │ 素材预览│ │ 编辑器  │ │ 克隆配置│ │ API配置 │ │  │
│  │  └─────────┘ └─────────┘ └─────────┘ └─────────┘ └─────────┘ │  │
│  │                           │                                   │  │
│  │  ┌────────────────────────┴────────────────────────────────┐ │  │
│  │  │                 State Management (Zustand)               │ │  │
│  │  │   ProjectStore │ EditorStore │ SettingsStore │ UIStore  │ │  │
│  │  └────────────────────────┬────────────────────────────────┘ │  │
│  │                           │                                   │  │
│  │  ┌────────────────────────┴────────────────────────────────┐ │  │
│  │  │                    Services Layer                        │ │  │
│  │  │  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐   │ │  │
│  │  │  │ LangChain│ │   TTS    │ │  Tauri   │ │ Subtitle │   │ │  │
│  │  │  │ Service  │ │ Service  │ │ Bridge   │ │ Parser   │   │ │  │
│  │  │  └──────────┘ └──────────┘ └──────────┘ └──────────┘   │ │  │
│  │  └─────────────────────────────────────────────────────────┘ │  │
│  └───────────────────────────────────────────────────────────────┘  │
│                                │                                    │
│                    Tauri IPC (invoke / listen)                      │
│                                │                                    │
│  ┌───────────────────────────────────────────────────────────────┐  │
│  │                    Main Process (Rust)                         │  │
│  │                                                               │  │
│  │  ┌──────────────────────────────────────────────────────────┐ │  │
│  │  │                    Tauri Commands                         │ │  │
│  │  │   file_ops │ ffmpeg_ops │ project_ops │ secure_storage   │ │  │
│  │  └──────────────────────────────────────────────────────────┘ │  │
│  └───────────────────────────────────────────────────────────────┘  │
│                                                                     │
├─────────────────────────────────────────────────────────────────────┤
│                         External Services                           │
│                                                                     │
│  ┌──────────┐  ┌───────────────────────────┐  ┌──────────┐        │
│  │  FFmpeg  │  │      LLM Providers        │  │   TTS    │        │
│  │  (Local) │  │  ┌───────┐ ┌───────────┐  │  │ Providers│        │
│  │          │  │  │OpenAI │ │ Anthropic │  │  │ ┌──────┐ │        │
│  │          │  │  └───────┘ └───────────┘  │  │ │MiniMax│ │        │
│  │          │  │  ┌───────┐ ┌───────────┐  │  │ └──────┘ │        │
│  │          │  │  │Deepseek│ │   Qwen   │  │  │ ┌──────┐ │        │
│  │          │  │  └───────┘ └───────────┘  │  │ │ Fish │ │        │
│  │          │  │        ↑                  │  │ └──────┘ │        │
│  │          │  │   LangChain.js 统一接口    │  │          │        │
│  └──────────┘  └───────────────────────────┘  └──────────┘        │
│                                                                     │
└─────────────────────────────────────────────────────────────────────┘
```

### 2.2 技术选型

| 层级 | 技术 | 版本 | 选型理由 |
|------|------|------|----------|
| **桌面框架** | Tauri | 2.0+ | 小体积(~15MB)、高性能、安全沙箱 |
| **前端框架** | React | 18+ | 生态成熟、Hooks 支持 |
| **类型系统** | TypeScript | 5.0+ | 类型安全、IDE 支持 |
| **状态管理** | Zustand | 4.0+ | 轻量、简洁、TS 友好 |
| **UI 组件** | shadcn/ui | latest | 可定制、Tailwind 集成 |
| **样式** | Tailwind CSS | 3.0+ | 原子化、快速开发 |
| **路由** | React Router | 6.0+ | 声明式路由 |
| **LLM 集成** | LangChain.js | latest | 多模型统一接口、流式支持 |
| **视频播放** | Plyr | 3.0+ | 轻量(~30KB)、可定制 |
| **构建工具** | Vite | 5.0+ | 快速 HMR |
| **音视频** | FFmpeg | 6.0+ | 行业标准 |

### 2.3 Tauri 插件依赖

```json
{
  "plugins": {
    "shell": {
      "open": true,
      "scope": [
        { "name": "ffmpeg", "cmd": "ffmpeg", "args": true },
        { "name": "ffprobe", "cmd": "ffprobe", "args": true }
      ]
    },
    "fs": {
      "scope": ["$APPDATA/**", "$DOCUMENT/**", "$DOWNLOAD/**", "$VIDEO/**", "$TEMP/**"]
    },
    "dialog": {
      "open": true,
      "save": true
    },
    "http": {
      "scope": [
        "https://api.openai.com/**",
        "https://api.anthropic.com/**",
        "https://api.deepseek.com/**",
        "https://dashscope.aliyuncs.com/**",
        "https://api.minimaxi.com/**",
        "https://api.fish.audio/**"
      ]
    },
    "store": { "enabled": true },
    "os": { "enabled": true },
    "process": { "enabled": true },
    "updater": { "enabled": true }
  }
}
```

> 说明：启用 TMDb 元数据功能（C7）时，需要在 `http.scope` 中追加 `https://api.themoviedb.org/**`。HTTP 白名单应支持后续按提供商扩展，且仅允许 HTTPS 域名。

**npm 依赖清单**:

```json
{
  "dependencies": {
    "@tauri-apps/api": "^2.0.0",
    "@tauri-apps/plugin-shell": "^2.0.0",
    "@tauri-apps/plugin-fs": "^2.0.0",
    "@tauri-apps/plugin-dialog": "^2.0.0",
    "@tauri-apps/plugin-http": "^2.0.0",
    "@tauri-apps/plugin-store": "^2.0.0",
    "@tauri-apps/plugin-os": "^2.0.0",
    "@tauri-apps/plugin-process": "^2.0.0",

    "langchain": "^0.3.0",
    "@langchain/openai": "^0.3.0",
    "@langchain/anthropic": "^0.3.0",
    "@langchain/community": "^0.3.0",

    "react": "^18.2.0",
    "react-dom": "^18.2.0",
    "react-router-dom": "^6.20.0",
    "zustand": "^4.4.0",

    "plyr-react": "^5.3.0",
    "subtitle": "^4.2.1",

    "zod": "^3.22.0",
    "date-fns": "^3.0.0",
    "uuid": "^9.0.0"
  }
}
```

### 2.4 目录结构

```
cine-narrator/
├── src/                              # 前端源码
│   ├── main.tsx                      # React 入口
│   ├── App.tsx                       # 根组件 + 路由
│   │
│   ├── pages/                        # 页面组件
│   │   ├── Home/                     # 首页（项目列表）
│   │   ├── Setup/                    # 首次启动引导
│   │   ├── Settings/                 # 全局设置
│   │   └── Project/                  # 项目工作区
│   │       ├── Import/               # 素材导入
│   │       ├── Analysis/             # 剧情分析
│   │       ├── Script/               # 脚本编辑
│   │       ├── Voice/                # 声音配置
│   │       └── Export/               # 导出合成
│   │
│   ├── components/                   # 通用组件
│   │   ├── ui/                       # shadcn/ui 组件
│   │   ├── VideoPlayer/              # 视频播放器
│   │   ├── Timeline/                 # 时间轴编辑器
│   │   ├── ScriptEditor/             # 脚本编辑器
│   │   ├── Waveform/                 # 音频波形
│   │   └── Layout/                   # 布局组件
│   │
│   ├── stores/                       # Zustand 状态管理
│   │   ├── projectStore.ts           # 项目状态
│   │   ├── editorStore.ts            # 编辑器状态
│   │   ├── settingsStore.ts          # 设置状态
│   │   └── uiStore.ts                # UI 状态
│   │
│   ├── services/                     # 业务服务
│   │   ├── llm/                      # LLM 服务 (LangChain)
│   │   │   ├── index.ts              # 统一导出
│   │   │   ├── factory.ts            # 模型工厂
│   │   │   ├── prompts/              # Prompt 模板
│   │   │   │   ├── sceneAnalysis.ts
│   │   │   │   ├── scriptGeneration.ts
│   │   │   │   └── templates.ts
│   │   │   └── chains/               # LangChain Chains
│   │   │       ├── analysisChain.ts
│   │   │       └── scriptChain.ts
│   │   │
│   │   ├── tts/                      # TTS 服务
│   │   │   ├── index.ts
│   │   │   ├── providers/
│   │   │   │   ├── minimax.ts
│   │   │   │   ├── fishAudio.ts
│   │   │   │   └── edgeTTS.ts
│   │   │   └── types.ts
│   │   │
│   │   ├── tauri/                    # Tauri API 封装
│   │   │   ├── file.ts
│   │   │   ├── ffmpeg.ts
│   │   │   ├── store.ts
│   │   │   └── dialog.ts
│   │   │
│   │   └── subtitle/                 # 字幕服务
│   │       ├── parser.ts
│   │       ├── srt.ts
│   │       └── ass.ts
│   │
│   ├── hooks/                        # 自定义 Hooks
│   │   ├── useProject.ts
│   │   ├── useLLM.ts
│   │   ├── useTTS.ts
│   │   ├── useFFmpeg.ts
│   │   └── useKeyboard.ts
│   │
│   ├── lib/                          # 工具函数
│   │   ├── time.ts                   # 时间格式化
│   │   ├── file.ts                   # 文件工具
│   │   ├── crypto.ts                 # 加密工具
│   │   └── constants.ts              # 常量定义
│   │
│   └── types/                        # TypeScript 类型
│       ├── project.ts
│       ├── subtitle.ts
│       ├── script.ts
│       ├── llm.ts
│       ├── tts.ts
│       └── settings.ts
│
├── src-tauri/                        # Tauri/Rust 后端
│   ├── src/
│   │   ├── main.rs
│   │   ├── lib.rs
│   │   ├── commands/
│   │   │   ├── mod.rs
│   │   │   ├── file.rs
│   │   │   ├── ffmpeg.rs
│   │   │   └── project.rs
│   │   └── utils/
│   │       └── mod.rs
│   │
│   ├── Cargo.toml
│   ├── tauri.conf.json
│   └── capabilities/
│       └── default.json
│
├── package.json
├── tsconfig.json
├── vite.config.ts
├── tailwind.config.js
└── README.md
```

---

## 三、功能规格

### 3.1 功能全景图

```
┌─────────────────────────────────────────────────────────────────────┐
│                         CineNarrator 功能模块                        │
├─────────────────────────────────────────────────────────────────────┤
│                                                                     │
│  ┌─────────────────┐  ┌─────────────────┐  ┌─────────────────┐     │
│  │   A. 系统设置   │  │   B. 项目管理   │  │   C. 素材导入   │     │
│  │                 │  │                 │  │                 │     │
│  │ • 首次启动引导 │  │ • 创建项目     │  │ • 视频导入     │     │
│  │ • LLM 配置     │  │ • 项目列表     │  │ • 字幕导入     │     │
│  │ • TTS 配置     │  │ • 保存/加载    │  │ • 内嵌字幕提取 │     │
│  │ • FFmpeg 配置  │  │ • 删除/导出    │  │ • 编码检测     │     │
│  │ • 界面偏好     │  │ • 自动保存     │  │ • 元数据获取   │     │
│  └─────────────────┘  └─────────────────┘  └─────────────────┘     │
│                                                                     │
│  ┌─────────────────┐  ┌─────────────────┐  ┌─────────────────┐     │
│  │   D. 剧情分析   │  │   E. 脚本生成   │  │   F. 声音合成   │     │
│  │                 │  │                 │  │                 │     │
│  │ • 字幕解析     │  │ • 风格选择     │  │ • 音频提取     │     │
│  │ • 场景分割     │  │ • LLM 生成     │  │ • 声音克隆     │     │
│  │ • 角色识别     │  │ • 脚本编辑器   │  │ • TTS 合成     │     │
│  │ • 剧情摘要     │  │ • 时间轴对齐   │  │ • 流式预览     │     │
│  │ • 节点标记     │  │ • 版本管理     │  │ • 音色库       │     │
│  └─────────────────┘  └─────────────────┘  └─────────────────┘     │
│                                                                     │
│  ┌─────────────────┐                                               │
│  │   G. 视频导出   │                                               │
│  │                 │                                               │
│  │ • 音画对齐     │                                               │
│  │ • 原声处理     │                                               │
│  │ • 格式选择     │                                               │
│  │ • 进度显示     │                                               │
│  │ • 断点续传     │                                               │
│  └─────────────────┘                                               │
│                                                                     │
└─────────────────────────────────────────────────────────────────────┘
```

### 3.2 模块 A：系统设置

#### A1. 首次启动引导

**触发条件**: 应用首次启动或未完成初始配置

**流程**:

```
[首次启动]
     │
     ▼
┌─────────────────────┐
│   欢迎页面          │
│   产品介绍 + 功能   │
└──────────┬──────────┘
           │
           ▼
┌─────────────────────┐     ┌─────────────────────┐
│   检测 FFmpeg       │────→│  未安装             │
│                     │     │  • 自动下载安装     │
└──────────┬──────────┘     │  • 手动指定路径     │
           │ [已安装]       └─────────────────────┘
           ▼
┌─────────────────────┐
│   配置 LLM          │
│   • 选择提供商      │
│   • 输入 API Key    │
│   • 选择默认模型    │
│   • 测试连接        │
└──────────┬──────────┘
           │
           ▼
┌─────────────────────┐
│   配置 TTS          │
│   • 选择提供商      │
│   • 输入 API Key    │
│   • 试听默认音色    │
└──────────┬──────────┘
           │
           ▼
┌─────────────────────┐
│   完成设置          │
│   进入主界面        │
└─────────────────────┘
```

**验收标准**:
- 引导流程可跳过，后续在设置中配置
- 引导流程可跳过，但首次使用云端 LLM/TTS/声音克隆/导出前必须完成《使用条款与隐私声明》确认
- 每步配置支持"测试连接"验证
- 配置信息加密存储

#### A2. LLM 多模型配置

**功能描述**: 支持多种 LLM 提供商，通过 LangChain.js 统一接口

**支持的提供商**:

| 提供商 | 包名 | 代表模型 | 优先级 |
|--------|------|----------|--------|
| OpenAI | @langchain/openai | gpt-4o, gpt-4o-mini | P0 |
| Anthropic | @langchain/anthropic | claude-3.5-sonnet, claude-3-opus | P0 |
| Deepseek | @langchain/openai (兼容) | deepseek-chat | P0 |
| 阿里云通义 | @langchain/community | qwen-max, qwen-plus | P1 |
| Azure OpenAI | @langchain/openai | gpt-4, gpt-35-turbo | P1 |

**配置界面**:

```
┌─────────────────────────────────────────────────────────────┐
│  LLM 设置                                                   │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  提供商:  [OpenAI     ▼]                                   │
│                                                             │
│  API Key: [••••••••••••••••••••]  [显示] [测试]            │
│                                                             │
│  自定义端点 (可选):                                         │
│  [https://api.openai.com/v1                    ]           │
│                                                             │
│  默认模型: [gpt-4o-mini ▼]                                 │
│                                                             │
│  ┌─────────────────────────────────────────────────────┐   │
│  │  高级设置                                     [展开] │   │
│  ├─────────────────────────────────────────────────────┤   │
│  │  Temperature:  [0.7    ]                            │   │
│  │  Max Tokens:   [4096   ]                            │   │
│  │  Top P:        [1.0    ]                            │   │
│  └─────────────────────────────────────────────────────┘   │
│                                                             │
│                              [取消]  [保存]                 │
└─────────────────────────────────────────────────────────────┘
```

#### A3. TTS 配置

**支持的提供商**:

| 提供商 | 声音克隆 | 中文支持 | 优先级 |
|--------|----------|----------|--------|
| MiniMax | ✅ | ✅ 优秀 | P0 |
| Fish Audio | ✅ | ✅ 优秀 | P1 |
| Edge TTS | ❌ | ✅ 良好 | P2 (免费备选) |

#### A4. 功能优先级汇总

| ID | 功能 | 描述 | 优先级 |
|----|------|------|--------|
| A1 | 首次启动引导 | 配置向导 | P0 |
| A2 | LLM 配置 | 多提供商 API 配置 | P0 |
| A3 | TTS 配置 | TTS 提供商配置 | P0 |
| A4 | FFmpeg 检测 | 自动检测/手动配置 | P0 |
| A7 | 合规与隐私确认 | 首次使用云端服务前确认条款与数据流 | P0 |
| A8 | 数据与密钥管理 | 清理 API Key/缓存/音色库 | P1 |
| A5 | 主题切换 | 深色/浅色模式 | P2 |
| A6 | 语言设置 | 中英文切换 | P2 |

### 3.3 模块 B：项目管理

| ID | 功能 | 描述 | 优先级 |
|----|------|------|--------|
| B1 | 创建项目 | 新建空项目 | P0 |
| B2 | 项目列表 | 展示所有项目 | P0 |
| B3 | 保存项目 | 手动保存当前状态 | P0 |
| B4 | 自动保存 | 定时自动保存 (可配置间隔) | P0 |
| B5 | 加载项目 | 打开已有项目 | P0 |
| B6 | 删除项目 | 删除项目及相关文件 | P0 |
| B7 | 导出项目 | 导出为可分享的包 | P2 |
| B8 | 导入项目 | 导入他人分享的项目 | P2 |

### 3.4 模块 C：素材导入

| ID | 功能 | 描述 | 优先级 |
|----|------|------|--------|
| C1 | 视频导入 | 支持 MP4/MKV/AVI/MOV | P0 |
| C2 | 字幕导入 | 支持 SRT/VTT 格式 | P0 |
| C3 | 拖拽导入 | 拖拽文件到窗口 | P0 |
| C4 | 编码检测 | 自动检测字幕编码 | P0 |
| C5 | 内嵌字幕提取 | FFmpeg 提取 MKV 内封字幕 | P1 |
| C6 | ASS 字幕支持 | 解析 ASS 格式 | P2 |
| C7 | 元数据获取 | TMDb API 获取电影信息 | P2 |

**验收标准**:
- 视频文件大小无限制（仅存储路径引用）
- 自动检测 UTF-8/GBK/GB2312 编码
- 支持拖拽导入

### 3.5 模块 D：剧情分析

| ID | 功能 | 描述 | 优先级 |
|----|------|------|--------|
| D1 | 字幕解析 | 提取时间轴、文本、说话人 | P0 |
| D2 | 场景分割 | 基于时间间隔自动分割 | P0 |
| D3 | 手动调整 | 手动调整场景边界 | P0 |
| D4 | 剧情摘要 | LLM 生成分场景摘要 | P1 |
| D5 | 角色识别 | 识别主要角色 | P1 |
| D6 | 关键节点 | 标记高潮、转折点 | P2 |

**自动场景分割规则 (D2)**:
- 主要依据字幕时间间隔（gap）进行切分；当字幕间隔大于阈值时产生新场景。
- 默认参数（可在“分析页-高级设置”中调整，P1 预留）：

| 参数 | 默认值 | 说明 |
|------|--------|------|
| minSceneDurationSec | 20 | 场景最短时长，避免碎片化 |
| maxSceneDurationSec | 180 | 场景最长时长，超过则强制拆分 |
| gapThresholdSec | 4 | 字幕间隔超过阈值则切分 |
| mergeGapThresholdSec | 2 | 小于阈值的间隔自动合并 |

- 若字幕缺失/极稀疏，按固定窗口（默认 60s）切分并允许人工调整。

**质量目标**:
- 自动分割后的场景平均时长 60–120 秒；目标人工调整比例 < 30%。

**验收标准**:
- 分割完成后可在时间轴预览并拖拽调整边界（D3）。
- 合并/拆分/新增场景后，相关脚本段落边界与字幕关联自动更新。

### 3.6 模块 E：脚本生成

| ID | 功能 | 描述 | 优先级 |
|----|------|------|--------|
| E1 | 风格选择 | 第一人称/旁白/吐槽 | P0 |
| E2 | LLM 生成 | 调用 LLM 生成脚本 | P0 |
| E3 | 流式输出 | 实时显示生成内容 | P0 |
| E4 | 脚本编辑器 | 富文本编辑 | P0 |
| E5 | 分段生成 | 按场景分段，支持单独重生成 | P0 |
| E6 | 时间轴对齐 | 脚本与视频时间关联 | P0 |
| E7 | 撤销/重做 | Ctrl+Z / Ctrl+Y | P0 |
| E8 | Prompt 模板 | 可自定义 Prompt | P1 |
| E9 | 版本历史 | 脚本多版本管理 | P1 |

**时间轴对齐规则 (E6)**:
- 每个 `ScriptSegment` 绑定对应场景的 `startTime/endTime`。
- 预估时长 `estimatedDuration` 基于字数与默认语速估计：
  - 默认阅读速度 `readingSpeedWpm = 220` 字/分钟，可在设置中调整（P1）。
  - `estimatedDuration = wordCount / readingSpeedWpm * 60`。
- 若预估时长超过场景时长 120%，生成后提示用户精简或允许自动压缩语速（0.8–1.25）。
- 支持段落级 `offsetMs` 微调，对齐误差目标 < 300ms。

**解说风格定义**:

```typescript
type NarrationStyle =
  | 'first_person'    // 第一人称回忆："那年夏天，我第一次见到了她..."
  | 'narrator'        // 旁观者叙述："主角此刻的内心充满了矛盾..."
  | 'commentary'      // 幽默吐槽："这波操作我给满分，不怕他骄傲"
  | 'documentary';    // 纪录片风格："1994年，肖申克监狱..."
```

### 3.7 模块 F：声音合成

| ID | 功能 | 描述 | 优先级 |
|----|------|------|--------|
| F1 | 音频提取 | 从视频提取指定时段音频 | P0 |
| F2 | 波形显示 | 可视化音频波形 | P1 |
| F3 | 声音克隆 | 调用 API 克隆音色 | P0 |
| F4 | TTS 合成 | 文本转语音 | P0 |
| F5 | 流式合成 | WebSocket 流式接收 | P0 |
| F6 | 参数调节 | 语速、音调、音量 | P0 |
| F7 | 段落试听 | 单段预览 | P0 |
| F8 | 音色库 | 保存已克隆音色复用 | P1 |
| F9 | 预设音色 | 无需克隆的内置音色 | P2 |

**克隆音频要求**:
- 时长：10-30 秒
- 质量：清晰人声，背景噪音少
- 内容：包含多种音调变化

**合成异常处理与回退**:

| 失败场景 | 自动策略 | 用户可选操作 |
|----------|----------|--------------|
| 网络/WS 中断 | 自动重试 3 次（指数退避）；保留已完成段落 | 继续合成/切换提供商 |
| 配额不足/鉴权失败 | 不自动重试，立即提示 | 更新 API Key/余额后重试 |
| 单段 TTS 失败 | 标记段落为 `error` 并跳过队列 | 单段重试/重新生成脚本 |
| 克隆失败 | 保留参考音频与参数 | 重新上传/改用预设音色 |

**隐私提示**:
- 声音克隆与云端 TTS 会上传用户选取的参考人声音频片段与文本至第三方服务（见 1.5）。
- 首次使用该能力前必须完成 A7 合规与隐私确认。

### 3.8 模块 G：视频导出

| ID | 功能 | 描述 | 优先级 |
|----|------|------|--------|
| G1 | 音画对齐 | 解说与视频时间轴对齐 | P0 |
| G2 | 原声处理 | 静音/降低/保留背景 | P0 |
| G3 | 格式选择 | MP4 (H.264) | P0 |
| G4 | 分辨率选择 | 1080p/720p/480p | P0 |
| G5 | 进度显示 | 实时显示导出进度 | P0 |
| G6 | 断点续传 | TTS 中断后可继续 | P1 |
| G7 | 导出音频 | 单独导出解说 MP3 | P1 |
| G8 | 导出脚本 | 导出 TXT/SRT | P1 |
| G9 | 字幕烧录 | 将解说词烧录为字幕 | P2 |

**音画对齐与时长处理 (G1)**:
- 默认策略：按段落 `startTime` 对齐；若 TTS 实际时长与场景时长差异 > 15%：
  - 优先在 0.8–1.25 范围内自动调节该段 `speed` 以匹配。
  - 若仍无法匹配，提示用户手动调整或允许溢出到下一场景（可选）。
- 目标对齐误差 < 300ms（以段落开始为对齐点）。
- 导出前提供整体预览及“全局偏移”滑块（±2000ms）。

---

## 四、数据模型

### 4.1 核心类型定义

```typescript
// ==================== 项目相关 ====================

/** 项目主结构 */
interface Project {
  id: string;                          // UUID
  name: string;                        // 项目名称
  createdAt: string;                   // ISO 日期字符串
  updatedAt: string;
  version: number;                     // 项目文件格式版本

  // 素材
  video: VideoAsset | null;
  subtitle: SubtitleAsset | null;

  // 电影信息 (可选)
  movieInfo: MovieInfo | null;

  // 分析结果
  scenes: Scene[];

  // 脚本
  script: NarrationScript | null;

  // 声音配置
  voiceConfig: VoiceConfig | null;

  // 合成状态
  synthesis: SynthesisState;

  // 导出配置
  exportConfig: ExportConfig;

  // 项目级配置 (可覆盖全局)
  llmConfigOverride?: Partial<LLMConfig>;
  ttsConfigOverride?: Partial<TTSConfig>;

  // 工作目录
  workDir: string;
}

/** 视频素材 */
interface VideoAsset {
  path: string;                        // 文件路径
  filename: string;
  duration: number;                    // 秒
  resolution: { width: number; height: number };
  fps: number;
  codec: string;
  size: number;                        // 字节
}

/** 字幕素材 */
interface SubtitleAsset {
  path: string;
  filename: string;
  format: 'srt' | 'ass' | 'vtt';
  encoding: string;
  entries: SubtitleEntry[];
}

/** 单条字幕 */
interface SubtitleEntry {
  id: number;
  startTime: number;                   // 秒
  endTime: number;
  text: string;
  speaker?: string;                    // ASS 可能包含
  style?: string;
}

/** 场景 */
interface Scene {
  id: string;
  index: number;
  startTime: number;
  endTime: number;
  subtitleIds: number[];               // 关联的字幕 ID
  splitReason?: 'auto_gap' | 'auto_silence' | 'fixed_window' | 'manual'; // 分割来源
  confidence?: number;                // 自动分割置信度 0-1
  summary?: string;                    // LLM 生成的摘要
  isKeyMoment: boolean;                // 是否关键节点
}

/** 电影信息 */
interface MovieInfo {
  title: string;
  originalTitle?: string;
  year?: number;
  overview?: string;
  genres?: string[];
  director?: string;
  cast?: { name: string; character: string }[];
  posterUrl?: string;
}

// ==================== 脚本相关 ====================

/** 解说脚本 */
interface NarrationScript {
  style: NarrationStyle;
  characterName?: string;              // 第一人称时的角色名
  segments: ScriptSegment[];
  versions: ScriptVersion[];           // 历史版本
  currentVersionId: string;
}

type NarrationStyle = 'first_person' | 'narrator' | 'commentary' | 'documentary';

/** 脚本片段 */
interface ScriptSegment {
  id: string;
  index: number;

  // 时间范围 (对应原片)
  startTime: number;
  endTime: number;

  // 关联
  sceneId: string;
  sourceSubtitleIds: number[];

  // 内容
  originalContext: string;             // 原片该时段的台词
  narrationText: string;               // 生成的解说词
  wordCount: number;                   // 字数

  // TTS 参数
  emotion: Emotion;
  speed: number;                       // 0.5-2.0

  // 时长
  estimatedDuration: number;           // 预估时长 (基于字数)
  offsetMs?: number;                  // 手动对齐偏移（毫秒，正值延后）
  actualDuration?: number;             // 实际 TTS 时长

  // 状态
  status: SegmentStatus;
  audioPath?: string;                  // 合成后的音频路径
  errorMessage?: string;
}

type Emotion = 'neutral' | 'happy' | 'sad' | 'excited' | 'tense' | 'mysterious';
type SegmentStatus = 'draft' | 'edited' | 'synthesizing' | 'synthesized' | 'error';

/** 脚本版本 */
interface ScriptVersion {
  id: string;
  createdAt: string;
  segments: ScriptSegment[];
  note?: string;
}

// ==================== 声音相关 ====================

/** 声音配置 */
interface VoiceConfig {
  type: 'preset' | 'cloned';

  // 预设音色
  presetVoiceId?: string;

  // 克隆音色
  clonedVoice?: {
    voiceId: string;
    name: string;
    referenceAudioPath: string;
    referenceText: string;
    createdAt: string;
  };

  // 通用参数
  defaultSpeed: number;                // 默认 1.0
  defaultPitch: number;                // 默认 0
  defaultVolume: number;               // 默认 1.0
}

/** 合成状态 */
interface SynthesisState {
  status: 'idle' | 'processing' | 'paused' | 'completed' | 'error';
  progress: number;                    // 0-100
  currentSegmentId?: string;
  completedSegmentIds: string[];
  errorMessage?: string;
}

// ==================== 导出相关 ====================

/** 导出配置 */
interface ExportConfig {
  resolution: '1080p' | '720p' | '480p' | 'original';
  quality: 'high' | 'medium' | 'low';
  format: 'mp4' | 'mkv';

  // 原声处理
  originalAudio: 'mute' | 'reduce' | 'keep_bgm';
  originalVolumePercent: number;       // 0-100, 仅 reduce 时有效

  // 可选功能
  burnSubtitle: boolean;
  outputPath?: string;
}

// ==================== 设置相关 ====================

/** LLM 配置 */
interface LLMConfig {
  provider: LLMProvider;
  model: string;
  apiKey: string;                      // 加密存储
  baseUrl?: string;                    // 自定义端点

  // 模型参数
  temperature: number;                 // 0-2, 默认 0.7
  maxTokens: number;                   // 默认 4096
  topP?: number;
}

type LLMProvider = 'openai' | 'anthropic' | 'deepseek' | 'qwen' | 'azure';

/** TTS 配置 */
interface TTSConfig {
  provider: TTSProvider;
  apiKey: string;                      // 加密存储

  // 提供商特定配置
  minimaxOptions?: {
    model: 'speech-2.6-hd' | 'speech-01';
  };
  fishAudioOptions?: {
    defaultReferenceId?: string;
  };
}

type TTSProvider = 'minimax' | 'fish-audio' | 'edge-tts';

/** 应用设置 */
interface AppSettings {
  // 服务配置
  llm: LLMConfig;
  tts: TTSConfig;

  // FFmpeg
  ffmpegPath: string;                  // 'auto' 或自定义路径

  // 默认导出配置
  defaultExport: ExportConfig;

  // 界面设置
  ui: {
    theme: 'light' | 'dark' | 'system';
    language: 'zh-CN' | 'en-US';
    autoSave: boolean;
    autoSaveInterval: number;          // 秒, 默认 60
  };

  // 分析/生成参数（可选）
  analysis?: {
    minSceneDurationSec: number;       // 默认 20
    maxSceneDurationSec: number;       // 默认 180
    gapThresholdSec: number;           // 默认 4
    mergeGapThresholdSec: number;      // 默认 2
    readingSpeedWpm: number;           // 默认 220 字/分钟
  };

  // 缓存设置
  cache: {
    maxSizeMB: number;                 // 默认 5000
    cleanupOnExit: boolean;
  };

  // 快捷键 (预留)
  shortcuts: Record<string, string>;

  // 合规与隐私确认
  legalConsent: {
    accepted: boolean;
    acceptedAt?: string;
    version: string;                   // 对应文档版本
  };

  // 初始化状态
  setupCompleted: boolean;
}
```

### 4.2 项目文件格式

项目保存为 JSON 文件，存储在 `$APPDATA/CineNarrator/projects/{id}/project.json`

```
$APPDATA/CineNarrator/
├── settings.json                      # 全局设置 (敏感信息加密)
├── voices/                            # 音色库
│   └── {voiceId}/
│       ├── reference.mp3
│       └── meta.json
└── projects/
    └── {projectId}/
        ├── project.json               # 项目数据
        ├── temp/                      # 临时文件
        │   ├── audio_clips/           # 提取的音频片段
        │   └── tts_output/            # TTS 生成的音频
        └── output/                    # 导出结果
```

---

## 五、接口设计

### 5.1 LangChain.js 服务层

```typescript
// services/llm/factory.ts

import { ChatOpenAI } from '@langchain/openai';
import { ChatAnthropic } from '@langchain/anthropic';
import { BaseChatModel } from '@langchain/core/language_models/chat_models';
import type { LLMConfig } from '@/types/settings';

/**
 * 创建 LLM 实例
 * 根据配置创建对应提供商的 Chat Model
 */
export function createChatModel(config: LLMConfig): BaseChatModel {
  const { provider, model, apiKey, baseUrl, temperature, maxTokens } = config;

  switch (provider) {
    case 'openai':
      return new ChatOpenAI({
        modelName: model,
        openAIApiKey: apiKey,
        temperature,
        maxTokens,
        configuration: baseUrl ? { baseURL: baseUrl } : undefined,
      });

    case 'anthropic':
      return new ChatAnthropic({
        modelName: model,
        anthropicApiKey: apiKey,
        temperature,
        maxTokens,
      });

    case 'deepseek':
      // Deepseek 兼容 OpenAI API
      return new ChatOpenAI({
        modelName: model,
        openAIApiKey: apiKey,
        temperature,
        maxTokens,
        configuration: {
          baseURL: baseUrl || 'https://api.deepseek.com/v1',
        },
      });

    case 'qwen':
      // 通义千问使用 DashScope API
      return new ChatOpenAI({
        modelName: model,
        openAIApiKey: apiKey,
        temperature,
        maxTokens,
        configuration: {
          baseURL: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
        },
      });

    default:
      throw new Error(`Unsupported LLM provider: ${provider}`);
  }
}

/**
 * 测试 LLM 连接
 */
export async function testConnection(config: LLMConfig): Promise<{
  success: boolean;
  error?: string;
  latency?: number;
}> {
  try {
    const startTime = Date.now();
    const model = createChatModel(config);

    await model.invoke([
      { role: 'user', content: 'Hello' }
    ]);

    return {
      success: true,
      latency: Date.now() - startTime,
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}
```

```typescript
// services/llm/chains/scriptChain.ts

import { PromptTemplate } from '@langchain/core/prompts';
import { StringOutputParser } from '@langchain/core/output_parsers';
import type { BaseChatModel } from '@langchain/core/language_models/chat_models';
import type { SubtitleEntry, Scene, NarrationStyle, ScriptSegment } from '@/types';

const SCRIPT_GENERATION_PROMPT = `你是一位专业的电影解说文案撰写专家。请根据以下信息生成电影解说脚本。

## 电影信息
{movieInfo}

## 当前场景
时间范围: {startTime} - {endTime}
原始台词:
{originalDialogue}

## 解说风格
{styleDescription}

## 要求
1. 生成的解说词应该{styleRequirement}
2. 控制在 {wordLimit} 字以内
3. 语言要生动有趣，有画面感
4. 结合原台词进行创作，但不要简单复述

## 输出格式
直接输出解说词文本，不要包含任何标记或前缀。`;

const STYLE_DESCRIPTIONS: Record<NarrationStyle, { description: string; requirement: string }> = {
  first_person: {
    description: '第一人称回忆叙述，以电影主角的视角讲述',
    requirement: '以"我"的口吻，带有回忆和感慨的语气',
  },
  narrator: {
    description: '旁观者叙述，客观但有温度地讲述故事',
    requirement: '客观描述但带有情感，像讲故事一样娓娓道来',
  },
  commentary: {
    description: '幽默吐槽风格，带有调侃和点评',
    requirement: '适当调侃，语言幽默风趣，可以有网络流行语',
  },
  documentary: {
    description: '纪录片风格，严肃专业的解说',
    requirement: '语言正式，信息密度高，类似纪录片旁白',
  },
};

/**
 * 生成单个场景的解说脚本
 */
export async function generateSceneScript(params: {
  model: BaseChatModel;
  scene: Scene;
  subtitles: SubtitleEntry[];
  movieInfo?: string;
  style: NarrationStyle;
  wordLimit?: number;
  onStream?: (token: string) => void;
}): Promise<string> {
  const { model, scene, subtitles, movieInfo, style, wordLimit = 200, onStream } = params;

  const styleInfo = STYLE_DESCRIPTIONS[style];

  // 获取场景内的字幕
  const sceneSubtitles = subtitles
    .filter(s => scene.subtitleIds.includes(s.id))
    .map(s => s.text)
    .join('\n');

  const prompt = PromptTemplate.fromTemplate(SCRIPT_GENERATION_PROMPT);

  const chain = prompt.pipe(model).pipe(new StringOutputParser());

  if (onStream) {
    // 流式输出
    let result = '';
    for await (const chunk of await chain.stream({
      movieInfo: movieInfo || '未提供电影信息',
      startTime: formatTime(scene.startTime),
      endTime: formatTime(scene.endTime),
      originalDialogue: sceneSubtitles || '(无台词)',
      styleDescription: styleInfo.description,
      styleRequirement: styleInfo.requirement,
      wordLimit: wordLimit.toString(),
    })) {
      result += chunk;
      onStream(chunk);
    }
    return result;
  } else {
    // 非流式
    return await chain.invoke({
      movieInfo: movieInfo || '未提供电影信息',
      startTime: formatTime(scene.startTime),
      endTime: formatTime(scene.endTime),
      originalDialogue: sceneSubtitles || '(无台词)',
      styleDescription: styleInfo.description,
      styleRequirement: styleInfo.requirement,
      wordLimit: wordLimit.toString(),
    });
  }
}

function formatTime(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}
```

### 5.2 TTS 服务层

```typescript
// services/tts/index.ts

import type { TTSConfig, VoiceConfig } from '@/types';
import { MiniMaxTTS } from './providers/minimax';
import { FishAudioTTS } from './providers/fishAudio';
import { EdgeTTS } from './providers/edgeTTS';

/** TTS 提供商接口 */
export interface TTSProvider {
  name: string;
  supportsCloning: boolean;

  /** 合成语音 */
  synthesize(params: {
    text: string;
    voiceId: string;
    speed?: number;
    pitch?: number;
    onChunk?: (chunk: ArrayBuffer) => void;
  }): Promise<ArrayBuffer>;

  /** 克隆声音 (可选) */
  cloneVoice?(params: {
    audioBuffer: ArrayBuffer;
    referenceText: string;
    voiceId: string;
  }): Promise<{ voiceId: string }>;

  /** 获取预设音色列表 */
  getPresetVoices(): Promise<{ id: string; name: string; preview?: string }[]>;
}

/** 创建 TTS 提供商实例 */
export function createTTSProvider(config: TTSConfig): TTSProvider {
  switch (config.provider) {
    case 'minimax':
      return new MiniMaxTTS(config.apiKey, config.minimaxOptions);
    case 'fish-audio':
      return new FishAudioTTS(config.apiKey, config.fishAudioOptions);
    case 'edge-tts':
      return new EdgeTTS();
    default:
      throw new Error(`Unsupported TTS provider: ${config.provider}`);
  }
}
```

```typescript
// services/tts/providers/minimax.ts

import type { TTSProvider } from '../index';

export class MiniMaxTTS implements TTSProvider {
  name = 'MiniMax';
  supportsCloning = true;

  private apiKey: string;
  private model: string;

  constructor(apiKey: string, options?: { model?: string }) {
    this.apiKey = apiKey;
    this.model = options?.model || 'speech-2.6-hd';
  }

  async synthesize(params: {
    text: string;
    voiceId: string;
    speed?: number;
    pitch?: number;
    onChunk?: (chunk: ArrayBuffer) => void;
  }): Promise<ArrayBuffer> {
    const { text, voiceId, speed = 1, pitch = 0, onChunk } = params;

    // WebSocket 流式合成
    return new Promise((resolve, reject) => {
      const ws = new WebSocket('wss://api.minimaxi.com/ws/v1/t2a_v2', {
        headers: { 'Authorization': `Bearer ${this.apiKey}` }
      });

      const audioChunks: ArrayBuffer[] = [];

      ws.onmessage = (event) => {
        const response = JSON.parse(event.data);

        if (response.event === 'connected_success') {
          // 发送任务开始
          ws.send(JSON.stringify({
            event: 'task_start',
            model: this.model,
            voice_setting: {
              voice_id: voiceId,
              speed,
              pitch,
              vol: 1,
            },
            audio_setting: {
              sample_rate: 32000,
              bitrate: 128000,
              format: 'mp3',
              channel: 1,
            },
          }));
        }

        if (response.event === 'task_started') {
          // 发送文本
          ws.send(JSON.stringify({
            event: 'task_continue',
            text,
          }));
        }

        if (response.data?.audio) {
          const chunk = hexToArrayBuffer(response.data.audio);
          audioChunks.push(chunk);
          onChunk?.(chunk);
        }

        if (response.is_final) {
          ws.send(JSON.stringify({ event: 'task_finish' }));
          ws.close();
          resolve(concatArrayBuffers(audioChunks));
        }
      };

      ws.onerror = (error) => reject(error);
    });
  }

  async cloneVoice(params: {
    audioBuffer: ArrayBuffer;
    referenceText: string;
    voiceId: string;
  }): Promise<{ voiceId: string }> {
    // 1. 上传音频文件
    const formData = new FormData();
    formData.append('file', new Blob([params.audioBuffer]), 'reference.mp3');
    formData.append('purpose', 'voice_clone');

    const uploadRes = await fetch('https://api.minimaxi.com/v1/files/upload', {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${this.apiKey}` },
      body: formData,
    });
    const { file } = await uploadRes.json();

    // 2. 克隆声音
    const cloneRes = await fetch('https://api.minimaxi.com/v1/voice_clone', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        file_id: file.file_id,
        voice_id: params.voiceId,
        clone_prompt: {
          prompt_audio: file.file_id,
          prompt_text: params.referenceText,
        },
        model: this.model,
      }),
    });

    await cloneRes.json();
    return { voiceId: params.voiceId };
  }

  async getPresetVoices() {
    return [
      { id: 'male-qn-qingse', name: '青涩青年音' },
      { id: 'female-shaonv', name: '少女音' },
      { id: 'male-qn-jingying', name: '精英青年音' },
      { id: 'female-yujie', name: '御姐音' },
      // ... 更多预设
    ];
  }
}

function hexToArrayBuffer(hex: string): ArrayBuffer {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < hex.length; i += 2) {
    bytes[i / 2] = parseInt(hex.substr(i, 2), 16);
  }
  return bytes.buffer;
}

function concatArrayBuffers(buffers: ArrayBuffer[]): ArrayBuffer {
  const totalLength = buffers.reduce((sum, b) => sum + b.byteLength, 0);
  const result = new Uint8Array(totalLength);
  let offset = 0;
  for (const buffer of buffers) {
    result.set(new Uint8Array(buffer), offset);
    offset += buffer.byteLength;
  }
  return result.buffer;
}
```

### 5.3 Tauri Commands

```typescript
// 前端调用接口定义

// ==================== 文件操作 ====================

/** 选择视频文件 */
invoke('select_video_file'): Promise<string | null>

/** 选择字幕文件 */
invoke('select_subtitle_file'): Promise<string | null>

/** 读取文件 */
invoke('read_file', { path: string }): Promise<Uint8Array>

/** 写入文件 */
invoke('write_file', { path: string, data: Uint8Array }): Promise<void>

/** 获取文件信息 */
invoke('get_file_info', { path: string }): Promise<{
  size: number;
  modified: string;
  created: string;
}>

/** 确保目录存在 */
invoke('ensure_dir', { path: string }): Promise<void>

// ==================== FFmpeg 操作 ====================

/** 检测 FFmpeg */
invoke('detect_ffmpeg'): Promise<{
  available: boolean;
  version?: string;
  path?: string;
}>

/** 探测视频信息 */
invoke('probe_video', { path: string }): Promise<VideoAsset>

/** 提取音频片段 */
invoke('extract_audio_clip', {
  videoPath: string;
  startTime: number;
  duration: number;
  outputPath: string;
}): Promise<void>

/** 提取内嵌字幕 */
invoke('extract_subtitle', { videoPath: string }): Promise<{
  found: boolean;
  subtitles?: { index: number; language: string; path: string }[];
}>

/** 合成最终视频 */
invoke('merge_audio_video', {
  videoPath: string;
  audioPath: string;
  outputPath: string;
  originalAudioMode: 'mute' | 'reduce' | 'keep';
  originalVolume?: number;
}): Promise<void>

// ==================== 项目管理 ====================

/** 保存项目 */
invoke('save_project', { project: Project }): Promise<void>

/** 加载项目 */
invoke('load_project', { id: string }): Promise<Project>

/** 列出所有项目 */
invoke('list_projects'): Promise<{
  id: string;
  name: string;
  updatedAt: string;
  thumbnail?: string;
}[]>

/** 删除项目 */
invoke('delete_project', { id: string }): Promise<void>

// ==================== 设置 ====================

/** 获取设置 */
invoke('get_settings'): Promise<AppSettings>

/** 保存设置 */
invoke('save_settings', { settings: AppSettings }): Promise<void>

/** 安全存储 API Key */
invoke('store_api_key', { provider: string; key: string }): Promise<void>

/** 读取 API Key */
invoke('get_api_key', { provider: string }): Promise<string | null>
```

---

## 六、用户界面

### 6.1 页面结构

```
┌─────────────────────────────────────────────────────────────────┐
│  ┌─────┐                                              ┌──────┐  │
│  │ ←   │  CineNarrator          [项目名称]            │ 设置 │  │
│  └─────┘                                              └──────┘  │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  ┌───────────────────────────────────────────────────────────┐  │
│  │                      工作流步骤导航                        │  │
│  │                                                           │  │
│  │   ┌──────┐    ┌──────┐    ┌──────┐    ┌──────┐    ┌────┐│  │
│  │   │1.导入│ → │2.分析│ → │3.脚本│ → │4.声音│ → │5.导出││  │
│  │   │  ✓   │    │  ●   │    │      │    │      │    │    ││  │
│  │   └──────┘    └──────┘    └──────┘    └──────┘    └────┘│  │
│  │                                                           │  │
│  └───────────────────────────────────────────────────────────┘  │
│                                                                 │
│  ┌───────────────────────────────────────────────────────────┐  │
│  │                                                           │  │
│  │                       主内容区域                          │  │
│  │                                                           │  │
│  │                    (根据当前步骤变化)                      │  │
│  │                                                           │  │
│  │                                                           │  │
│  │                                                           │  │
│  │                                                           │  │
│  │                                                           │  │
│  └───────────────────────────────────────────────────────────┘  │
│                                                                 │
│  ┌───────────────────────────────────────────────────────────┐  │
│  │                                                           │  │
│  │                      [上一步]  [下一步]                   │  │
│  │                                                           │  │
│  └───────────────────────────────────────────────────────────┘  │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

### 6.2 脚本编辑页（核心）

```
┌─────────────────────────────────────────────────────────────────────┐
│                            脚本编辑                                  │
├─────────────────────────────────────────────────────────────────────┤
│                                                                     │
│  ┌─────────────────────────────────┐  ┌───────────────────────────┐│
│  │                                 │  │                           ││
│  │         视频预览区域            │  │       脚本编辑区域         ││
│  │                                 │  │                           ││
│  │   ┌───────────────────────┐    │  │  解说风格: [第一人称 ▼]    ││
│  │   │                       │    │  │                           ││
│  │   │    < Video Player >   │    │  │  ┌───────────────────────┐││
│  │   │                       │    │  │  │ 场景 1 (00:00-02:30)  │││
│  │   └───────────────────────┘    │  │  │                       │││
│  │                                 │  │  │ 那是1994年的夏天，   │││
│  │   ▶ ━━━━━━━●━━━━━━━ 02:30      │  │  │ 我第一次见到了她...  │││
│  │                                 │  │  │                       │││
│  │   [原声: 50%  ▼]                │  │  │ 字数: 156  预估: 12s  │││
│  │                                 │  │  └───────────────────────┘││
│  └─────────────────────────────────┘  │  [重新生成] [试听] [编辑]  ││
│                                       │                           ││
│  ┌─────────────────────────────────┐  │  ┌───────────────────────┐││
│  │           字幕时间轴            │  │  │ 场景 2 (02:30-05:00)  │││
│  │                                 │  │  │                       │││
│  │  ┌───┬───┬───┬───┬───┬───┬──┐ │  │  │ ...                   │││
│  │  │ 1 │ 2 │ 3 │ 4 │ 5 │...│  │ │  │  │                       │││
│  │  └───┴───┴───┴───┴───┴───┴──┘ │  │  └───────────────────────┘││
│  │                                 │  │                           ││
│  │  [+场景] [-] [合并] [拆分]      │  │  [全部生成] [全部试听]    ││
│  └─────────────────────────────────┘  └───────────────────────────┘│
│                                                                     │
└─────────────────────────────────────────────────────────────────────┘
```

### 6.3 设置页面

```
┌─────────────────────────────────────────────────────────────────────┐
│                              设置                                    │
├─────────────────────────────────────────────────────────────────────┤
│                                                                     │
│  ┌─────────────┐  ┌─────────────────────────────────────────────┐  │
│  │             │  │                                             │  │
│  │  [LLM 设置] │  │  LLM 服务配置                               │  │
│  │             │  │                                             │  │
│  │  TTS 设置   │  │  提供商:    [OpenAI        ▼]              │  │
│  │             │  │                                             │  │
│  │  FFmpeg     │  │  API Key:   [••••••••••••••] [显示] [测试]  │  │
│  │             │  │                                             │  │
│  │  界面       │  │  自定义端点 (可选):                         │  │
│  │             │  │  [                                     ]    │  │
│  │  缓存       │  │                                             │  │
│  │             │  │  默认模型:  [gpt-4o-mini   ▼]              │  │
│  │  关于       │  │                                             │  │
│  │             │  │  ┌─────────────────────────────────────┐   │  │
│  │             │  │  │ 高级设置                      [展开] │   │  │
│  │             │  │  └─────────────────────────────────────┘   │  │
│  │             │  │                                             │  │
│  │             │  │  连接状态: ● 已连接 (延迟: 234ms)          │  │
│  │             │  │                                             │  │
│  └─────────────┘  │                           [取消] [保存]    │  │
│                   └─────────────────────────────────────────────┘  │
│                                                                     │
└─────────────────────────────────────────────────────────────────────┘
```

---

## 七、非功能性需求

### 7.1 性能要求

| 指标 | 要求 | 测试条件 |
|------|------|----------|
| 应用启动时间 | < 2 秒 | 冷启动 |
| 视频导入响应 | < 3 秒 | 2GB 视频文件 |
| 字幕解析速度 | < 1 秒 | 10000 条字幕 |
| UI 交互响应 | < 100ms | 所有点击操作 |
| 内存占用 | < 500MB | 不含视频缓冲 |
| 安装包大小 | < 30MB | 不含 FFmpeg |

### 7.2 兼容性要求

| 平台 | 最低版本 | 测试优先级 |
|------|----------|------------|
| Windows | Windows 10 (1803+) | P0 |
| macOS | macOS 10.15+ | P1 |
| Linux | Ubuntu 20.04+ | P2 |

| 依赖 | 处理方式 |
|------|----------|
| FFmpeg | 引导下载或手动指定路径 |
| WebView2 | Windows 自动安装 |

### 7.3 安全要求

| 要求 | 实现方式 |
|------|----------|
| API Key 加密存储 | Tauri plugin-store + AES-256 |
| 不上传用户视频 | 所有视频处理在本地 |
| HTTPS 通信 | 所有 API 请求强制 HTTPS |
| 最小权限原则 | Tauri capabilities 严格限制 |
| 敏感信息脱敏 | 日志中不记录 API Key |

### 7.4 可用性要求

| 要求 | 说明 |
|------|------|
| 离线可用 | 除 LLM/TTS API 外，其他功能离线可用 |
| 错误恢复 | API 失败自动重试 3 次 |
| 进度保存 | TTS 中断后可从断点继续 |
| 数据持久化 | 异常退出不丢失数据（自动保存） |

---

## 八、开发规划

### 8.1 阶段划分

```
┌─────────────────────────────────────────────────────────────────────┐
│                          开发阶段规划                                │
├─────────────────────────────────────────────────────────────────────┤
│                                                                     │
│  Phase 1: 基础框架 + 设置系统                                       │
│  ══════════════════════════════                                     │
│  • Tauri 2.0 + React + TypeScript 项目初始化                       │
│  • shadcn/ui 组件库集成                                            │
│  • 首次启动引导流程                                                │
│  • 设置页面 (LLM/TTS/FFmpeg 配置)                                  │
│  • FFmpeg 检测与配置                                               │
│  • 视频导入 + Plyr 播放器集成                                      │
│  • SRT 字幕解析                                                    │
│  • 项目 CRUD + 自动保存                                            │
│  • 快捷键系统基础                                                   │
│                                                                     │
│  Phase 2: LangChain + 脚本生成                                      │
│  ══════════════════════════════                                     │
│  • LangChain.js 集成                                               │
│  • 多 LLM 提供商支持 (OpenAI/Anthropic/Deepseek)                   │
│  • Prompt 模板系统                                                 │
│  • 场景分割算法                                                    │
│  • 剧情分析 + 摘要生成                                             │
│  • 脚本编辑器 (富文本)                                             │
│  • 流式输出显示                                                    │
│  • 撤销/重做功能                                                   │
│  • 脚本版本管理                                                    │
│                                                                     │
│  Phase 3: TTS + 声音克隆                                            │
│  ══════════════════════════════                                     │
│  • TTS 提供商抽象层                                                │
│  • MiniMax API 集成                                                │
│  • 音频片段提取 (FFmpeg)                                           │
│  • 音频波形可视化                                                  │
│  • 声音克隆功能                                                    │
│  • 流式 TTS 合成                                                   │
│  • 分段试听                                                        │
│  • 音色库管理                                                      │
│                                                                     │
│  Phase 4: 视频导出                                                  │
│  ══════════════════════════════                                     │
│  • 音画对齐算法                                                    │
│  • 原声处理 (静音/降低/保留)                                       │
│  • FFmpeg 视频编码                                                 │
│  • 导出进度显示                                                    │
│  • 断点续传                                                        │
│  • 单独导出音频/脚本                                               │
│                                                                     │
│  Phase 5: 优化完善                                                  │
│  ══════════════════════════════                                     │
│  • ASS 字幕支持                                                    │
│  • 内嵌字幕提取                                                    │
│  • Fish Audio 提供商                                               │
│  • 深色模式                                                        │
│  • 性能优化                                                        │
│  • 自动更新 (Tauri Updater)                                        │
│  • 多平台打包分发                                                  │
│                                                                     │
└─────────────────────────────────────────────────────────────────────┘
```

### 8.2 Phase 1 详细任务

| 任务 | 描述 | 预估复杂度 |
|------|------|------------|
| 项目初始化 | create-tauri-app + Vite + React | 低 |
| UI 框架 | shadcn/ui + Tailwind 配置 | 低 |
| 路由配置 | React Router 页面路由 | 低 |
| 状态管理 | Zustand stores 基础结构 | 中 |
| Tauri 插件 | 配置所需插件 | 低 |
| 设置页面 | LLM/TTS/FFmpeg 配置 UI | 中 |
| 安全存储 | API Key 加密存储 | 中 |
| FFmpeg 检测 | 检测/下载/配置 | 中 |
| 视频导入 | 文件选择 + 信息探测 | 中 |
| 视频播放 | Plyr 集成 | 低 |
| 字幕解析 | SRT parser | 中 |
| 项目管理 | CRUD + 本地存储 | 中 |
| 自动保存 | 定时保存逻辑 | 低 |

### 8.3 里程碑

| 里程碑 | 交付物 | 完成标准 |
|--------|--------|----------|
| M1: 框架搭建 | 可运行的空壳应用 | 设置页面可配置 API |
| M2: 素材导入 | 视频+字幕导入功能 | 能预览视频和字幕 |
| M3: 脚本生成 | LLM 生成解说脚本 | 流式输出、可编辑 |
| M4: 语音合成 | TTS 语音合成 | 可克隆声音、分段试听 |
| M5: 视频导出 | 完整导出流程 | 能导出最终视频 |
| M6: 正式发布 | v1.0.0 | 多平台打包、文档完善 |

---

## 九、风险管理

### 9.1 技术风险

| 风险 | 可能性 | 影响 | 缓解措施 |
|------|--------|------|----------|
| LangChain.js 版本不稳定 | 中 | 高 | 锁定版本、持续关注更新 |
| 多模型 Prompt 兼容性 | 中 | 中 | 针对不同模型调优 Prompt |
| MiniMax API 变更 | 低 | 高 | 抽象接口、支持多 TTS |
| FFmpeg 跨平台兼容 | 中 | 中 | 充分测试、提供手动配置 |
| WebView2 兼容问题 | 低 | 中 | 引导安装、错误提示 |
| 音画对齐精度 | 中 | 中 | 算法迭代、手动微调 |

### 9.2 外部依赖

| 依赖 | 必需性 | 风险 | 替代方案 |
|------|--------|------|----------|
| OpenAI API | 可选 | API 限制/费用 | Anthropic/Deepseek |
| Anthropic API | 可选 | API 限制 | OpenAI/Deepseek |
| MiniMax API | 必需 | API 变更 | Fish Audio |
| FFmpeg | 必需 | 无 | 无替代 |
| Tauri | 必需 | 框架更新 | 跟进官方更新 |

### 9.3 风险监控

- 每周检查依赖库更新
- 关键 API 添加健康检查
- 用户反馈渠道 (GitHub Issues)

---

## 十、附录

### A. 术语表

| 术语 | 定义 |
|------|------|
| TTS | Text-to-Speech，文字转语音 |
| 声音克隆 | 从参考音频复制音色特征 |
| LLM | Large Language Model，大语言模型 |
| LangChain | LLM 应用开发框架 |
| Tauri | 跨平台桌面应用框架 |
| FFmpeg | 开源音视频处理工具 |

### B. 参考资料

| 资源 | 链接 |
|------|------|
| Tauri 2.0 文档 | https://v2.tauri.app |
| LangChain.js 文档 | https://js.langchain.com |
| MiniMax API | https://api.minimax.chat |
| Fish Audio API | https://docs.fish.audio |
| FFmpeg 文档 | https://ffmpeg.org/documentation.html |
| shadcn/ui | https://ui.shadcn.com |

### C. 更新日志

| 版本 | 日期 | 变更内容 |
|------|------|----------|
| v1.0.0 | 2024-12 | 初始版本 |
| v1.1.0 | 2024-12 | 补充 LangChain 集成、Tauri 插件、数据模型、首次启动引导 |

---

> **文档版本**: v1.1.0
> **最后更新**: 2024-12
> **维护者**: CineNarrator Team
