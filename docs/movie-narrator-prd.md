# 电影解说生成器 - 产品需求文档 (PRD)

> **项目名称**: CineNarrator (暂定)
> **技术栈**: Tauri 2.0 + React + TypeScript
> **版本**: v0.1.0 Draft
> **更新日期**: 2024-12

---

## 一、产品愿景

### 1.1 产品定位

一款**本地运行、开源免费**的电影解说视频生成工具。区别于传统旁白解说，本工具通过**声音克隆技术**，让电影主角"亲自"为观众讲述故事，打造"主角跨越时空与你对话"的沉浸式体验。

### 1.2 核心价值主张

```
传统解说：第三方旁白 + 画面 → 观众被动接收信息
本产品：  主角声音 + 第一人称叙事 + 画面 → 观众沉浸式体验
```

### 1.3 目标用户

| 用户类型 | 需求场景 | 痛点 |
|----------|----------|------|
| 影视解说 UP 主 | 批量生产解说视频 | 剪辑耗时、配音成本高、同质化严重 |
| 个人内容创作者 | 业余爱好、学习剪辑 | 专业工具门槛高、缺乏特色 |
| 影视爱好者 | 制作个人收藏版解说 | 无专业技能 |

---

## 二、核心功能需求

### 2.1 功能全景图

```
┌─────────────────────────────────────────────────────────────────┐
│                        CineNarrator                             │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  ┌─────────────┐   ┌─────────────┐   ┌─────────────┐           │
│  │  素材导入   │ → │  剧情分析   │ → │  脚本生成   │           │
│  │             │   │             │   │             │           │
│  │ • 视频文件  │   │ • 字幕解析  │   │ • LLM 生成  │           │
│  │ • 字幕文件  │   │ • 场景识别  │   │ • 人工编辑  │           │
│  │ • 元数据    │   │ • 角色识别  │   │ • 时间对齐  │           │
│  └─────────────┘   └─────────────┘   └─────────────┘           │
│         │                                   │                   │
│         ▼                                   ▼                   │
│  ┌─────────────┐   ┌─────────────┐   ┌─────────────┐           │
│  │  声音克隆   │ ← │  TTS 合成   │ ← │  音频处理   │           │
│  │             │   │             │   │             │           │
│  │ • 角色音频  │   │ • 流式合成  │   │ • 音量均衡  │           │
│  │ • 克隆训练  │   │ • 情感控制  │   │ • 背景音乐  │           │
│  │ • 音色管理  │   │ • 语速调节  │   │ • 音效叠加  │           │
│  └─────────────┘   └─────────────┘   └─────────────┘           │
│                           │                                     │
│                           ▼                                     │
│                    ┌─────────────┐                              │
│                    │  视频合成   │                              │
│                    │             │                              │
│                    │ • 音画对齐  │                              │
│                    │ • 预览播放  │                              │
│                    │ • 格式导出  │                              │
│                    └─────────────┘                              │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

### 2.2 功能模块详解

#### 模块 A：素材导入

| 功能 | 描述 | 优先级 |
|------|------|--------|
| A1. 视频导入 | 支持 MP4/MKV/AVI 等常见格式 | P0 |
| A2. 字幕导入 | 支持 SRT/ASS/VTT 外挂字幕 | P0 |
| A3. 内嵌字幕提取 | 通过 FFmpeg 提取 MKV 内封字幕 | P1 |
| A4. 元数据获取 | 调用 TMDb/OMDb API 获取电影信息 | P2 |
| A5. 项目管理 | 创建/保存/加载项目 | P0 |

**验收标准**:
- 支持拖拽导入
- 视频文件大小无限制（本地处理）
- 自动检测字幕编码（UTF-8/GBK 等）

#### 模块 B：剧情分析

| 功能 | 描述 | 优先级 |
|------|------|--------|
| B1. 字幕解析 | 解析时间轴、说话人、台词 | P0 |
| B2. 场景分割 | 基于时间间隔/台词内容识别场景边界 | P1 |
| B3. 角色识别 | 从 ASS 字幕或元数据识别角色 | P1 |
| B4. 剧情摘要 | LLM 生成分场景剧情摘要 | P0 |
| B5. 关键节点标记 | 自动/手动标记高潮、转折点 | P2 |

**验收标准**:
- SRT 解析准确率 100%
- ASS 样式、说话人信息完整保留
- 场景分割支持手动调整

#### 模块 C：脚本生成

| 功能 | 描述 | 优先级 |
|------|------|--------|
| C1. 解说风格选择 | 第一人称回忆/旁观者/吐槽等 | P0 |
| C2. LLM 脚本生成 | 基于剧情生成结构化解说脚本 | P0 |
| C3. 脚本编辑器 | 富文本编辑、时间轴关联 | P0 |
| C4. 分段生成 | 按场景分段生成，支持单独重生成 | P1 |
| C5. Prompt 模板 | 可自定义 LLM prompt 模板 | P2 |

**脚本数据结构**:
```typescript
interface NarrationScript {
  movieTitle: string;
  totalDuration: number;
  segments: ScriptSegment[];
}

interface ScriptSegment {
  id: string;
  startTime: number;      // 秒
  endTime: number;
  originalDialogue: string;  // 原台词参考
  narrationText: string;     // 生成的解说词
  emotion: 'neutral' | 'happy' | 'sad' | 'excited' | 'tense';
  speakingRate: number;      // 0.5 - 2.0
  status: 'draft' | 'confirmed' | 'synthesized';
}
```

#### 模块 D：声音克隆

| 功能 | 描述 | 优先级 |
|------|------|--------|
| D1. 角色音频提取 | 从视频指定时间段提取音频 | P0 |
| D2. 音频片段管理 | 保存、试听、选择最佳片段 | P0 |
| D3. 声音克隆 | 调用 MiniMax API 克隆音色 | P0 |
| D4. 音色库管理 | 保存已克隆音色供复用 | P1 |
| D5. 预设音色 | 内置常用音色（无需克隆） | P2 |

**克隆音频要求**:
- 时长：10-30 秒为佳
- 质量：清晰人声，背景噪音少
- 内容：包含多种音调变化

#### 模块 E：TTS 合成

| 功能 | 描述 | 优先级 |
|------|------|--------|
| E1. 流式合成 | WebSocket 流式接收音频 | P0 |
| E2. 分段合成 | 按脚本分段逐一合成 | P0 |
| E3. 参数调节 | 语速、音调、音量 | P0 |
| E4. 情感控制 | 根据脚本标记调整情感 | P1 |
| E5. 合成预览 | 单段试听、全片预览 | P0 |

#### 模块 F：视频合成

| 功能 | 描述 | 优先级 |
|------|------|--------|
| F1. 音画对齐 | 解说音频与视频时间轴对齐 | P0 |
| F2. 原声处理 | 静音/降低原声/保留背景音 | P1 |
| F3. 字幕烧录 | 可选：将解说词烧录为字幕 | P2 |
| F4. 格式导出 | MP4 (H.264)，可选分辨率 | P0 |
| F5. 进度显示 | 实时显示合成进度 | P0 |

---

## 三、用户流程设计

### 3.1 主流程

```
┌──────────────────────────────────────────────────────────────────┐
│                          用户操作流程                             │
└──────────────────────────────────────────────────────────────────┘

 [启动应用]
     │
     ▼
 ┌───────────────┐
 │  创建新项目   │ ←───────────────────────────┐
 └───────┬───────┘                             │
         │                                     │
         ▼                                     │
 ┌───────────────┐     ┌───────────────┐      │
 │  导入视频     │ ──→ │  导入字幕     │      │
 └───────┬───────┘     └───────┬───────┘      │
         │                     │              │
         └──────────┬──────────┘              │
                    │                         │
                    ▼                         │
         ┌───────────────────┐                │
         │  预览 & 确认素材   │                │
         └─────────┬─────────┘                │
                   │                          │
                   ▼                          │
         ┌───────────────────┐                │
         │  选择解说风格     │                │
         │  • 第一人称回忆   │                │
         │  • 旁观者叙述     │                │
         │  • 幽默吐槽       │                │
         └─────────┬─────────┘                │
                   │                          │
                   ▼                          │
         ┌───────────────────┐                │
         │  LLM 生成脚本     │ ←── [重新生成] │
         └─────────┬─────────┘                │
                   │                          │
                   ▼                          │
         ┌───────────────────┐                │
         │  编辑 & 调整脚本   │                │
         └─────────┬─────────┘                │
                   │                          │
                   ▼                          │
         ┌───────────────────┐                │
         │  提取角色音频     │                │
         │  (选择时间段)     │                │
         └─────────┬─────────┘                │
                   │                          │
                   ▼                          │
         ┌───────────────────┐                │
         │  克隆声音         │ ←── [更换音色] │
         └─────────┬─────────┘                │
                   │                          │
                   ▼                          │
         ┌───────────────────┐                │
         │  TTS 合成解说     │                │
         │  (显示进度)       │                │
         └─────────┬─────────┘                │
                   │                          │
                   ▼                          │
         ┌───────────────────┐                │
         │  预览完整效果     │ ───→ [不满意] ─┘
         └─────────┬─────────┘
                   │ [满意]
                   ▼
         ┌───────────────────┐
         │  导出最终视频     │
         └─────────┬─────────┘
                   │
                   ▼
              [完成] ✓
```

### 3.2 异常流程

| 场景 | 处理方式 |
|------|----------|
| 字幕编码错误 | 提示用户选择正确编码，提供常见编码列表 |
| LLM API 超时 | 自动重试 3 次，失败后提示手动重试 |
| 声音克隆失败 | 提示更换音频片段，或使用预设音色 |
| TTS 合成中断 | 支持断点续传，已合成片段不丢失 |
| FFmpeg 错误 | 显示详细错误信息，提供常见问题 FAQ |

---

## 四、技术架构

### 4.1 整体架构

```
┌─────────────────────────────────────────────────────────────────┐
│                         CineNarrator                            │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│   ┌─────────────────────────────────────────────────────────┐   │
│   │                    React 前端 (渲染进程)                  │   │
│   │                                                         │   │
│   │  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐   │   │
│   │  │ 项目管理 │ │ 素材预览 │ │ 脚本编辑 │ │ 音视频   │   │   │
│   │  │   页面   │ │   页面   │ │   页面   │ │ 合成页面 │   │   │
│   │  └──────────┘ └──────────┘ └──────────┘ └──────────┘   │   │
│   │                         │                               │   │
│   │  ┌──────────────────────┴────────────────────────────┐ │   │
│   │  │              状态管理 (Zustand)                    │ │   │
│   │  │  • ProjectStore  • EditorStore  • SettingsStore   │ │   │
│   │  └──────────────────────┬────────────────────────────┘ │   │
│   └─────────────────────────┼───────────────────────────────┘   │
│                             │                                   │
│                             │ Tauri IPC (invoke / listen)       │
│                             │                                   │
│   ┌─────────────────────────┼───────────────────────────────┐   │
│   │                    Rust 后端 (主进程)                     │   │
│   │                         │                               │   │
│   │  ┌──────────────────────┴────────────────────────────┐ │   │
│   │  │                  Command 层                        │ │   │
│   │  │  • file_commands  • ffmpeg_commands  • api_proxy  │ │   │
│   │  └──────────────────────┬────────────────────────────┘ │   │
│   │                         │                               │   │
│   │  ┌──────────────────────┴────────────────────────────┐ │   │
│   │  │                  Service 层                        │ │   │
│   │  │  • SubtitleParser  • FFmpegService  • Storage     │ │   │
│   │  └───────────────────────────────────────────────────┘ │   │
│   └─────────────────────────────────────────────────────────┘   │
│                                                                 │
├─────────────────────────────────────────────────────────────────┤
│                        外部依赖                                  │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐        │
│  │  FFmpeg  │  │ Claude   │  │ MiniMax  │  │  TMDb    │        │
│  │  (本地)  │  │  API     │  │  API     │  │  API     │        │
│  └──────────┘  └──────────┘  └──────────┘  └──────────┘        │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

### 4.2 技术选型

| 层级 | 技术 | 选型理由 |
|------|------|----------|
| **框架** | Tauri 2.0 | 小体积、高性能、安全 |
| **前端** | React 18 + TypeScript | 生态成熟、类型安全 |
| **状态管理** | Zustand | 轻量、简洁、TS 友好 |
| **UI 组件** | shadcn/ui + Tailwind | 可定制、美观 |
| **视频播放** | video.js | 功能完整、可扩展 |
| **后端** | Rust (Tauri 内置) | 文件操作、进程调用 |
| **本地存储** | SQLite (可选) / JSON | 项目数据持久化 |
| **外部调用** | FFmpeg CLI | 音视频处理行业标准 |

### 4.3 目录结构

```
cine-narrator/
├── src/                          # 前端源码
│   ├── main.tsx                  # 入口
│   ├── App.tsx                   # 根组件
│   ├── routes/                   # 页面路由
│   │   ├── index.tsx             # 首页/项目列表
│   │   ├── project/              # 项目工作区
│   │   │   ├── import.tsx        # 素材导入
│   │   │   ├── analysis.tsx      # 剧情分析
│   │   │   ├── script.tsx        # 脚本编辑
│   │   │   ├── voice.tsx         # 声音设置
│   │   │   └── export.tsx        # 导出合成
│   │   └── settings.tsx          # 全局设置
│   │
│   ├── components/               # 通用组件
│   │   ├── ui/                   # shadcn 组件
│   │   ├── video-player/         # 视频播放器
│   │   ├── timeline-editor/      # 时间轴编辑器
│   │   ├── script-editor/        # 脚本编辑器
│   │   └── waveform/             # 音频波形
│   │
│   ├── stores/                   # Zustand 状态
│   │   ├── project.ts            # 项目状态
│   │   ├── editor.ts             # 编辑器状态
│   │   └── settings.ts           # 设置状态
│   │
│   ├── services/                 # 业务服务
│   │   ├── tauri/                # Tauri API 封装
│   │   │   ├── file.ts           # 文件操作
│   │   │   ├── ffmpeg.ts         # FFmpeg 调用
│   │   │   └── shell.ts          # 命令行
│   │   ├── api/                  # 外部 API
│   │   │   ├── llm.ts            # LLM 调用
│   │   │   ├── minimax.ts        # MiniMax TTS
│   │   │   └── tmdb.ts           # 电影元数据
│   │   └── subtitle/             # 字幕处理
│   │       ├── parser.ts         # 解析器
│   │       └── types.ts          # 类型定义
│   │
│   ├── hooks/                    # 自定义 Hooks
│   │   ├── useProject.ts
│   │   ├── useFFmpeg.ts
│   │   └── useTTS.ts
│   │
│   ├── lib/                      # 工具函数
│   │   ├── time.ts               # 时间格式化
│   │   ├── file.ts               # 文件工具
│   │   └── constants.ts          # 常量
│   │
│   └── types/                    # TypeScript 类型
│       ├── project.ts
│       ├── subtitle.ts
│       ├── script.ts
│       └── audio.ts
│
├── src-tauri/                    # Tauri/Rust 后端
│   ├── src/
│   │   ├── main.rs               # 入口
│   │   ├── lib.rs                # 库入口
│   │   ├── commands/             # Tauri Commands
│   │   │   ├── mod.rs
│   │   │   ├── file.rs           # 文件操作
│   │   │   ├── ffmpeg.rs         # FFmpeg 封装
│   │   │   └── project.rs        # 项目管理
│   │   └── services/             # 业务逻辑
│   │       ├── mod.rs
│   │       ├── subtitle.rs       # 字幕解析
│   │       └── storage.rs        # 数据存储
│   │
│   ├── Cargo.toml                # Rust 依赖
│   ├── tauri.conf.json           # Tauri 配置
│   └── capabilities/             # 权限配置
│       └── default.json
│
├── package.json
├── tsconfig.json
├── vite.config.ts
├── tailwind.config.js
└── README.md
```

### 4.4 数据模型

```typescript
// types/project.ts

/** 项目主结构 */
interface Project {
  id: string;
  name: string;
  createdAt: Date;
  updatedAt: Date;

  // 素材
  video: VideoAsset | null;
  subtitle: SubtitleAsset | null;

  // 电影信息
  movieInfo: MovieInfo | null;

  // 脚本
  script: NarrationScript | null;

  // 声音配置
  voiceConfig: VoiceConfig | null;

  // 合成状态
  synthesis: SynthesisState;

  // 导出配置
  exportConfig: ExportConfig;
}

/** 视频素材 */
interface VideoAsset {
  path: string;
  filename: string;
  duration: number;        // 秒
  resolution: {
    width: number;
    height: number;
  };
  fps: number;
  codec: string;
  size: number;            // 字节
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
  startTime: number;       // 秒
  endTime: number;
  text: string;
  speaker?: string;        // ASS 可能有
  style?: string;          // ASS 样式
}

/** 电影信息（来自 TMDb） */
interface MovieInfo {
  title: string;
  originalTitle: string;
  year: number;
  overview: string;
  genres: string[];
  director: string;
  cast: {
    name: string;
    character: string;
  }[];
  posterUrl?: string;
}

/** 解说脚本 */
interface NarrationScript {
  style: 'first_person' | 'narrator' | 'commentary';
  characterName?: string;  // 第一人称时的角色名
  totalDuration: number;
  segments: ScriptSegment[];
}

/** 脚本片段 */
interface ScriptSegment {
  id: string;
  index: number;

  // 时间范围（对应原片）
  startTime: number;
  endTime: number;

  // 内容
  originalContext: string;   // 原片该时段的台词/情节
  narrationText: string;     // 生成的解说词

  // TTS 参数
  emotion: Emotion;
  speed: number;             // 0.5-2.0

  // 状态
  status: 'draft' | 'edited' | 'synthesizing' | 'synthesized' | 'error';
  audioPath?: string;        // 合成后的音频路径
  audioDuration?: number;    // 合成音频时长
  errorMessage?: string;
}

type Emotion = 'neutral' | 'happy' | 'sad' | 'excited' | 'tense' | 'mysterious';

/** 声音配置 */
interface VoiceConfig {
  type: 'preset' | 'cloned';

  // 预设音色
  presetVoiceId?: string;

  // 克隆音色
  clonedVoice?: {
    voiceId: string;
    referenceAudioPath: string;
    referenceText: string;
    createdAt: Date;
  };

  // 通用参数
  defaultSpeed: number;
  defaultPitch: number;
  defaultVolume: number;
}

/** 合成状态 */
interface SynthesisState {
  status: 'idle' | 'processing' | 'completed' | 'error';
  progress: number;          // 0-100
  currentSegment?: number;
  totalSegments?: number;
  errorMessage?: string;
}

/** 导出配置 */
interface ExportConfig {
  resolution: '1080p' | '720p' | '480p';
  quality: 'high' | 'medium' | 'low';
  originalAudio: 'mute' | 'reduce' | 'keep_bgm';
  burnSubtitle: boolean;
  outputPath?: string;
}
```

---

## 五、接口设计

### 5.1 Tauri Commands (Rust → TS)

```typescript
// 文件操作
invoke('select_video_file'): Promise<string | null>
invoke('select_subtitle_file'): Promise<string | null>
invoke('read_file', { path: string }): Promise<Uint8Array>
invoke('write_file', { path: string, data: Uint8Array }): Promise<void>
invoke('get_file_info', { path: string }): Promise<FileInfo>

// FFmpeg 操作
invoke('probe_video', { path: string }): Promise<VideoInfo>
invoke('extract_audio_clip', {
  videoPath: string,
  start: number,
  duration: number,
  outputPath: string
}): Promise<void>
invoke('extract_subtitle', { videoPath: string }): Promise<string | null>
invoke('merge_audio_video', {
  videoPath: string,
  audioPath: string,
  outputPath: string,
  options: MergeOptions
}): Promise<void>

// 项目管理
invoke('save_project', { project: Project }): Promise<void>
invoke('load_project', { id: string }): Promise<Project>
invoke('list_projects'): Promise<ProjectSummary[]>
invoke('delete_project', { id: string }): Promise<void>

// 字幕解析
invoke('parse_subtitle', { path: string }): Promise<SubtitleEntry[]>
```

### 5.2 外部 API 调用 (前端)

```typescript
// services/api/llm.ts
export async function generateScript(params: {
  subtitles: SubtitleEntry[];
  movieInfo?: MovieInfo;
  style: ScriptStyle;
  customPrompt?: string;
}): Promise<ScriptSegment[]>

// services/api/minimax.ts
export async function cloneVoice(params: {
  referenceAudioPath: string;
  referenceText: string;
  voiceId: string;
}): Promise<CloneResult>

export async function synthesizeSpeech(params: {
  text: string;
  voiceId: string;
  options: TTSOptions;
  onChunk?: (chunk: ArrayBuffer) => void;
}): Promise<ArrayBuffer>

// services/api/tmdb.ts
export async function searchMovie(query: string): Promise<MovieSearchResult[]>
export async function getMovieDetails(id: number): Promise<MovieInfo>
```

---

## 六、界面设计

### 6.1 页面结构

```
┌─────────────────────────────────────────────────────────────────┐
│  ┌─────┐                                              ┌──────┐  │
│  │ ←   │  CineNarrator           项目名称             │ 设置 │  │
│  └─────┘                                              └──────┘  │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  ┌───────────────────────────────────────────────────────────┐  │
│  │                      工作流导航                            │  │
│  │  ┌────────┐  ┌────────┐  ┌────────┐  ┌────────┐  ┌─────┐ │  │
│  │  │ 1.导入 │→│ 2.分析 │→│ 3.脚本 │→│ 4.声音 │→│5.导出│ │  │
│  │  │   ✓    │  │   ●    │  │        │  │        │  │     │ │  │
│  │  └────────┘  └────────┘  └────────┘  └────────┘  └─────┘ │  │
│  └───────────────────────────────────────────────────────────┘  │
│                                                                 │
│  ┌───────────────────────────────────────────────────────────┐  │
│  │                                                           │  │
│  │                                                           │  │
│  │                      主内容区域                            │  │
│  │                                                           │  │
│  │                   (根据当前步骤变化)                        │  │
│  │                                                           │  │
│  │                                                           │  │
│  └───────────────────────────────────────────────────────────┘  │
│                                                                 │
│  ┌───────────────────────────────────────────────────────────┐  │
│  │                      底部操作栏                            │  │
│  │                                         [上一步] [下一步] │  │
│  └───────────────────────────────────────────────────────────┘  │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

### 6.2 脚本编辑页（核心页面）

```
┌─────────────────────────────────────────────────────────────────┐
│                         脚本编辑                                 │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  ┌─────────────────────────────┐  ┌──────────────────────────┐  │
│  │                             │  │                          │  │
│  │       视频预览区域          │  │      脚本编辑区域         │  │
│  │                             │  │                          │  │
│  │    ┌─────────────────┐     │  │  场景 1 (00:00 - 02:30)   │  │
│  │    │                 │     │  │  ┌──────────────────────┐ │  │
│  │    │   Video Player  │     │  │  │ 那是1994年的夏天，  │ │  │
│  │    │                 │     │  │  │ 我第一次见到了她... │ │  │
│  │    └─────────────────┘     │  │  └──────────────────────┘ │  │
│  │                             │  │  [重新生成] [试听]       │  │
│  │  ▶ ━━━━━━━●━━━━━━━ 02:30   │  │                          │  │
│  │                             │  │  场景 2 (02:30 - 05:00)   │  │
│  └─────────────────────────────┘  │  ┌──────────────────────┐ │  │
│                                   │  │ ...                  │ │  │
│  ┌─────────────────────────────┐  │  └──────────────────────┘ │  │
│  │       字幕时间轴             │  │                          │  │
│  │ ┌───┬───┬───┬───┬───┬───┐  │  │                          │  │
│  │ │ 1 │ 2 │ 3 │ 4 │ 5 │...│  │  │                          │  │
│  │ └───┴───┴───┴───┴───┴───┘  │  │                          │  │
│  └─────────────────────────────┘  └──────────────────────────┘  │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

---

## 七、非功能性需求

### 7.1 性能要求

| 指标 | 要求 |
|------|------|
| 应用启动时间 | < 2 秒 |
| 2小时视频导入 | < 10 秒 |
| 字幕解析速度 | < 1 秒 (10000条) |
| UI 响应延迟 | < 100ms |
| 内存占用 | < 500MB (不含视频预览) |

### 7.2 兼容性要求

| 平台 | 最低版本 |
|------|----------|
| Windows | Windows 10 (1803+) |
| macOS | macOS 10.15+ |
| Linux | Ubuntu 20.04+ |

| 依赖 | 说明 |
|------|------|
| FFmpeg | 内嵌或引导安装 |
| WebView2 | Windows 自动安装 |

### 7.3 安全要求

- API Key 本地加密存储（使用系统 Keychain）
- 不上传用户视频文件
- 所有 API 通信使用 HTTPS
- 遵循 Tauri 最小权限原则

### 7.4 国际化

- 初版仅支持中文
- 预留 i18n 架构，后续支持英文

---

## 八、开发阶段规划

### Phase 1: 基础框架 (MVP)

**目标**: 跑通核心流程

```
✓ 项目初始化 (Tauri + React + TS)
✓ 基础 UI 框架 (shadcn/ui)
✓ 视频导入 + 预览
✓ SRT 字幕解析
✓ FFmpeg 集成
✓ 项目保存/加载
```

### Phase 2: 脚本生成

**目标**: LLM 集成，脚本编辑

```
□ LLM API 集成 (Claude)
□ 剧情分析功能
□ 脚本生成 + 编辑器
□ 时间轴关联
□ 多种解说风格
```

### Phase 3: 声音合成

**目标**: TTS + 声音克隆

```
□ MiniMax API 集成
□ 角色音频提取
□ 声音克隆功能
□ 流式 TTS 合成
□ 音色库管理
```

### Phase 4: 视频导出

**目标**: 完整输出流程

```
□ 音画对齐算法
□ 原声处理选项
□ 视频编码导出
□ 进度显示
□ 错误恢复
```

### Phase 5: 优化完善

**目标**: 生产可用

```
□ ASS 字幕支持
□ 内嵌字幕提取
□ 批量处理
□ 性能优化
□ 打包分发
```

---

## 九、风险与依赖

### 9.1 技术风险

| 风险 | 影响 | 缓解措施 |
|------|------|----------|
| MiniMax API 变更 | 声音克隆失效 | 抽象接口，支持多 TTS 提供商 |
| FFmpeg 兼容性 | 部分格式失败 | 提供 FFmpeg 版本检测 |
| LLM 输出不稳定 | 脚本质量波动 | 多次生成 + 人工编辑 |
| WebView2 兼容 | Windows 显示异常 | 引导安装 WebView2 |

### 9.2 外部依赖

| 依赖 | 必需性 | 替代方案 |
|------|--------|----------|
| Claude API | 必需 | OpenAI / 本地模型 |
| MiniMax API | 必需 | Fish Audio / ElevenLabs |
| FFmpeg | 必需 | 无替代 |
| TMDb API | 可选 | 手动输入 |

---

## 十、开放问题

以下问题需后续讨论确定：

1. **商业模式**: 纯开源？还是核心开源 + 付费功能？
2. **离线模式**: 是否支持本地 LLM/TTS？（如 Ollama + GPT-SoVITS）
3. **多语言**: 是否支持非中文电影？
4. **协作功能**: 是否支持多人协作编辑？
5. **插件系统**: 是否开放 TTS/LLM 提供商插件？

---

## 附录

### A. 竞品分析

| 产品 | 类型 | 特点 | 差异点 |
|------|------|------|--------|
| 剪映 | 综合剪辑 | 功能全面 | 无声音克隆 |
| 必剪 | B站配套 | AI字幕 | 无解说生成 |
| Descript | 国外SaaS | AI音频编辑 | 价格高、无中文 |
| 本产品 | 专注解说 | 声音克隆 | 垂直场景、开源 |

### B. 参考资料

- [Tauri 2.0 文档](https://tauri.app/v2/)
- [MiniMax API 文档](https://api.minimax.chat/)
- [FFmpeg 文档](https://ffmpeg.org/documentation.html)
- [Claude API 文档](https://docs.anthropic.com/)

---

> 文档版本: v0.1.0
> 最后更新: 2024-12
> 作者: [待定]
