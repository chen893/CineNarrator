# CineNarrator PRD 评审报告

> **评审版本**: v0.1.0 Draft
> **评审日期**: 2024-12

---

## 评审总结

| 维度 | 评分 | 说明 |
|------|------|------|
| 功能完整性 | ⭐⭐⭐⭐ | 核心流程覆盖，部分细节缺失 |
| 技术架构 | ⭐⭐⭐ | 整体合理，LangChain 集成未体现 |
| 数据模型 | ⭐⭐⭐⭐ | 结构清晰，部分字段缺失 |
| 用户体验 | ⭐⭐⭐ | 主流程清晰，异常处理不足 |
| 可行性 | ⭐⭐⭐⭐ | 技术可行，部分复杂度被低估 |

---

## 一、关键遗漏项（必须补充）

### 1.1 LangChain 多模型支持（用户明确要求）

**问题**: 文档中只提到 Claude API，未体现 LangChain 集成和多模型切换

**需要补充**:

```typescript
// 新增：LLM 配置数据结构
interface LLMConfig {
  provider: 'openai' | 'anthropic' | 'azure' | 'google' | 'deepseek' | 'qwen';
  model: string;           // 如 'gpt-4', 'claude-3-opus', 'deepseek-chat'
  apiKey: string;          // 加密存储
  baseUrl?: string;        // 自定义端点（兼容 OpenAI 格式的服务）
  temperature: number;     // 0-1
  maxTokens: number;
}

// services/llm/ 目录结构应更新为:
services/
  └── llm/
      ├── index.ts           // 统一导出
      ├── langchain.ts       // LangChain 初始化
      ├── providers/         // 各提供商适配
      │   ├── openai.ts
      │   ├── anthropic.ts
      │   ├── azure.ts
      │   └── deepseek.ts
      ├── prompts/           // Prompt 模板
      │   ├── script-generation.ts
      │   ├── scene-analysis.ts
      │   └── templates.ts
      └── chains/            // LangChain Chains
          ├── analysis-chain.ts
          └── script-chain.ts
```

**架构图需更新**:

```
┌─────────────────────────────────────────┐
│            LLM Service Layer            │
├─────────────────────────────────────────┤
│                LangChain.js             │
│  ┌─────────┐ ┌─────────┐ ┌─────────┐   │
│  │ OpenAI  │ │ Claude  │ │Deepseek │   │
│  └─────────┘ └─────────┘ └─────────┘   │
│         ↑         ↑          ↑         │
│         └────┬────┴────┬─────┘         │
│              │ 统一接口 │               │
│              └────┬────┘               │
└───────────────────┼─────────────────────┘
                    ▼
            [ Script Generation ]
```

**新增功能项**:

| 功能 | 描述 | 优先级 |
|------|------|--------|
| C6. 模型选择 | 设置页面选择 LLM 提供商和模型 | P0 |
| C7. API 配置 | 配置各提供商的 API Key 和参数 | P0 |
| C8. 模型测试 | 一键测试 API 连通性 | P1 |

---

### 1.2 Tauri 2.0 插件清单缺失

**问题**: 未明确列出需要的 Tauri 插件

**需要补充**:

```json
// tauri.conf.json 的 plugins 配置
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
      "scope": ["$APPDATA/*", "$DOCUMENT/*", "$DOWNLOAD/*", "$VIDEO/*"]
    },
    "dialog": {
      "open": true,
      "save": true
    },
    "http": {
      "scope": [
        "https://api.anthropic.com/*",
        "https://api.openai.com/*",
        "https://api.minimaxi.com/*",
        "https://api.themoviedb.org/*"
      ]
    },
    "store": {},
    "os": {},
    "process": {}
  }
}
```

**新增依赖清单**:

| 插件 | 用途 | npm 包 |
|------|------|--------|
| @tauri-apps/plugin-shell | FFmpeg 调用 | 必需 |
| @tauri-apps/plugin-fs | 文件读写 | 必需 |
| @tauri-apps/plugin-dialog | 文件选择对话框 | 必需 |
| @tauri-apps/plugin-http | API 请求 | 必需 |
| @tauri-apps/plugin-store | 本地配置存储 | 必需 |
| @tauri-apps/plugin-os | 系统信息 | 可选 |
| @tauri-apps/plugin-updater | 自动更新 | Phase 5 |

---

### 1.3 TTS 多提供商支持

**问题**: 只提到 MiniMax，未体现 TTS 提供商抽象

**需要补充**:

```typescript
// 新增：TTS 配置
interface TTSConfig {
  provider: 'minimax' | 'fish-audio' | 'elevenlabs' | 'edge-tts';
  apiKey?: string;

  // MiniMax 特有
  minimaxOptions?: {
    model: 'speech-2.6-hd' | 'speech-01';
  };

  // Fish Audio 特有
  fishAudioOptions?: {
    referenceId?: string;
  };
}

// TTS 提供商抽象接口
interface TTSProvider {
  name: string;
  supportCloning: boolean;
  synthesize(text: string, voiceId: string, options: TTSOptions): Promise<ArrayBuffer>;
  cloneVoice?(audioBuffer: ArrayBuffer, text: string): Promise<string>;  // 返回 voiceId
}
```

---

## 二、技术架构问题

### 2.1 视频播放器选型建议修改

**问题**: video.js 在 Tauri 中可能过重

**建议**: 改用原生 `<video>` + 自定义控件，或使用轻量级方案

```typescript
// 推荐方案
| 方案 | 体积 | 功能 | 推荐度 |
|------|------|------|--------|
| 原生 video + 自定义 UI | 0KB | 基础 | ⭐⭐⭐⭐ |
| plyr | 30KB | 中等 | ⭐⭐⭐⭐⭐ |
| video.js | 500KB+ | 完整 | ⭐⭐ |
```

### 2.2 字幕解析复杂度被低估

**问题**: ASS 字幕解析复杂度高，文档描述过于简单

**实际挑战**:

```
ASS 字幕特殊性:
├── 样式定义（字体、颜色、位置）
├── 特效标签（\blur, \fad, \move 等）
├── 说话人识别（需要从样式名推断）
├── 多语言混排
└── 时间精度（厘秒级 vs SRT 的毫秒级）
```

**建议**:
- Phase 1 只支持 SRT
- Phase 5 再支持 ASS（复杂度高）
- 使用 `ass-compiler` 或 `libass` 绑定

### 2.3 流式数据处理

**问题**: 未详细说明流式处理机制

**需要补充**:

```typescript
// LLM 流式输出
interface StreamCallbacks {
  onToken: (token: string) => void;      // 逐 token 输出
  onSegment: (segment: ScriptSegment) => void;  // 完成一个段落
  onError: (error: Error) => void;
  onComplete: () => void;
}

// TTS 流式合成
interface TTSStreamCallbacks {
  onChunk: (audioChunk: ArrayBuffer) => void;   // 音频块
  onProgress: (percent: number) => void;
  onComplete: (fullAudio: ArrayBuffer) => void;
}
```

---

## 三、数据模型改进

### 3.1 Project 结构补充

```typescript
interface Project {
  // ... 现有字段 ...

  // 新增：LLM 配置（项目级别可覆盖全局）
  llmConfig?: Partial<LLMConfig>;

  // 新增：TTS 配置
  ttsConfig?: Partial<TTSConfig>;

  // 新增：工作目录
  workDir: string;           // 项目工作目录（临时文件）

  // 新增：版本控制
  version: number;           // 项目文件格式版本

  // 新增：历史记录
  history: {
    scriptVersions: ScriptVersion[];      // 脚本历史版本
    lastExportPath?: string;
  };
}

interface ScriptVersion {
  id: string;
  createdAt: Date;
  segments: ScriptSegment[];
  note?: string;
}
```

### 3.2 ScriptSegment 补充

```typescript
interface ScriptSegment {
  // ... 现有字段 ...

  // 新增：字数统计（用于预估时长）
  wordCount: number;

  // 新增：预估音频时长（TTS 前）
  estimatedDuration: number;

  // 新增：实际与预估差异（用于调整）
  durationDelta?: number;

  // 新增：是否需要调速
  needSpeedAdjust: boolean;

  // 新增：关联的原字幕 ID 列表
  sourceSubtitleIds: number[];
}
```

### 3.3 新增：全局设置结构

```typescript
interface AppSettings {
  // LLM 全局配置
  llm: LLMConfig;

  // TTS 全局配置
  tts: TTSConfig;

  // FFmpeg 路径（可自定义）
  ffmpegPath: string;

  // 默认导出设置
  defaultExport: ExportConfig;

  // 界面设置
  ui: {
    theme: 'light' | 'dark' | 'system';
    language: 'zh-CN' | 'en-US';
    autoSave: boolean;
    autoSaveInterval: number;  // 秒
  };

  // 缓存设置
  cache: {
    maxSize: number;           // MB
    cleanupOnExit: boolean;
  };
}
```

---

## 四、用户流程问题

### 4.1 缺少的关键流程

**问题**: 以下流程未在文档中体现

| 流程 | 重要性 | 说明 |
|------|--------|------|
| 首次启动引导 | 高 | API Key 配置、FFmpeg 检测 |
| 模型切换流程 | 高 | 用户要求支持多模型 |
| 脚本版本回退 | 中 | 用户可能想恢复之前的版本 |
| 音频片段选择 | 高 | 从视频中选择最佳克隆素材 |
| 错误恢复流程 | 高 | TTS 失败后如何续传 |

### 4.2 首次启动引导流程

```
[首次启动]
     │
     ▼
┌─────────────────┐
│  欢迎页面       │
│  介绍核心功能   │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│  检测 FFmpeg    │──→ [未安装] → 引导下载/配置路径
└────────┬────────┘
         │ [已安装]
         ▼
┌─────────────────┐
│  配置 LLM       │
│  • 选择提供商   │
│  • 输入 API Key │
│  • 测试连接     │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│  配置 TTS       │
│  • 选择提供商   │
│  • 输入 API Key │
│  • 试听效果     │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│  完成设置       │
│  进入主界面     │
└─────────────────┘
```

---

## 五、接口设计补充

### 5.1 LangChain 相关接口

```typescript
// services/llm/langchain.ts

import { ChatOpenAI } from '@langchain/openai';
import { ChatAnthropic } from '@langchain/anthropic';

// 创建 LLM 实例
export function createLLM(config: LLMConfig): BaseChatModel {
  switch (config.provider) {
    case 'openai':
      return new ChatOpenAI({
        modelName: config.model,
        openAIApiKey: config.apiKey,
        temperature: config.temperature,
        maxTokens: config.maxTokens,
        configuration: config.baseUrl ? { baseURL: config.baseUrl } : undefined
      });
    case 'anthropic':
      return new ChatAnthropic({
        modelName: config.model,
        anthropicApiKey: config.apiKey,
        temperature: config.temperature,
        maxTokens: config.maxTokens
      });
    // ... 其他提供商
  }
}

// 脚本生成接口
export async function generateNarrationScript(params: {
  llm: BaseChatModel;
  subtitles: SubtitleEntry[];
  movieInfo?: MovieInfo;
  style: NarrationStyle;
  onStream?: (token: string) => void;
}): Promise<ScriptSegment[]>

// 场景分析接口
export async function analyzeScenes(params: {
  llm: BaseChatModel;
  subtitles: SubtitleEntry[];
  movieInfo?: MovieInfo;
}): Promise<Scene[]>
```

### 5.2 设置页面相关接口

```typescript
// Tauri Commands 补充
invoke('get_settings'): Promise<AppSettings>
invoke('save_settings', { settings: AppSettings }): Promise<void>
invoke('test_llm_connection', { config: LLMConfig }): Promise<{ success: boolean; error?: string }>
invoke('test_tts_connection', { config: TTSConfig }): Promise<{ success: boolean; error?: string }>
invoke('get_ffmpeg_version'): Promise<string | null>
invoke('set_ffmpeg_path', { path: string }): Promise<boolean>
```

---

## 六、安全性补充

### 6.1 API Key 存储

**问题**: 文档提到"加密存储"但未说明具体方案

**建议方案**:

```typescript
// 使用 Tauri 的 stronghold 或系统 keychain
// 不要直接存储在 JSON 配置中

// Tauri plugin-store 配合加密
import { Store } from '@tauri-apps/plugin-store';

const secureStore = new Store('secure-config.dat');

// 存储时加密
async function saveApiKey(provider: string, key: string) {
  // 使用 Tauri 提供的加密能力
  await secureStore.set(`apiKey:${provider}`, await encrypt(key));
  await secureStore.save();
}
```

### 6.2 敏感信息处理

| 数据 | 存储位置 | 安全措施 |
|------|----------|----------|
| API Keys | plugin-store (加密) | AES-256 加密 |
| 项目文件 | 本地 JSON | 不含敏感信息 |
| 临时音频 | 工作目录 | 退出时可选清理 |
| 日志文件 | AppData | 脱敏处理 |

---

## 七、性能优化补充

### 7.1 大文件处理

**问题**: 文档说"视频文件大小无限制"但未说明如何处理

**建议**:

```typescript
// 视频不加载到内存，只存储路径
// 预览使用 video 标签直接读取文件

// 字幕使用流式解析
async function parseSubtitleStream(path: string): AsyncGenerator<SubtitleEntry> {
  const stream = await openFileStream(path);
  // 逐行解析，不一次性加载
}

// 长列表使用虚拟滚动
// 推荐：@tanstack/react-virtual
```

### 7.2 缓存策略

```typescript
interface CacheStrategy {
  // TTS 结果缓存（避免重复合成）
  ttsCache: {
    key: string;           // hash(text + voiceId + options)
    audioPath: string;
    createdAt: Date;
    size: number;
  }[];

  // LLM 结果缓存（相同输入不重复请求）
  llmCache: {
    key: string;           // hash(subtitles + style + prompt)
    result: ScriptSegment[];
    createdAt: Date;
  }[];
}
```

---

## 八、遗漏的功能需求

### 8.1 高优先级遗漏

| 功能 | 说明 | 建议阶段 |
|------|------|----------|
| 快捷键系统 | 视频控制、编辑器操作 | Phase 1 |
| 撤销/重做 | 脚本编辑支持 Ctrl+Z | Phase 1 |
| 自动保存 | 防止数据丢失 | Phase 1 |
| 导出解说音频 | 单独导出 MP3 | Phase 4 |
| 导出脚本文本 | 导出 TXT/SRT | Phase 4 |

### 8.2 中优先级遗漏

| 功能 | 说明 | 建议阶段 |
|------|------|----------|
| 音频波形显示 | 可视化选择克隆片段 | Phase 3 |
| 人声分离 | 提取干净的角色声音 | Phase 3 |
| 进度通知 | 系统通知长任务完成 | Phase 4 |
| 项目导入导出 | 分享项目文件 | Phase 5 |

### 8.3 低优先级遗漏

| 功能 | 说明 | 建议阶段 |
|------|------|----------|
| 深色模式 | UI 主题切换 | Phase 5 |
| 多语言 UI | 英文界面 | Phase 5 |
| 数据统计 | 使用时长、项目数量 | Phase 5 |

---

## 九、文档修改建议

### 9.1 需要修改的章节

| 章节 | 修改内容 |
|------|----------|
| 4.2 技术选型 | 添加 LangChain.js；修改视频播放器选型 |
| 4.3 目录结构 | 添加 llm/ 目录结构；添加 settings 相关 |
| 4.4 数据模型 | 添加 LLMConfig、TTSConfig、AppSettings |
| 5.1 Tauri Commands | 添加设置相关命令 |
| 5.2 外部 API | 重构为 LangChain 统一接口 |
| 3.1 主流程 | 添加首次启动引导流程 |
| 8 开发阶段 | Phase 2 改为"LangChain + 多模型支持" |

### 9.2 需要新增的章节

| 章节 | 内容 |
|------|------|
| 4.5 插件依赖清单 | Tauri 插件列表及配置 |
| 6.3 设置页面设计 | API 配置、偏好设置 UI |
| 7.5 日志与调试 | 日志级别、错误上报 |
| 11 Prompt 设计 | LLM prompt 模板文档 |

---

## 十、总结与下一步

### 10.1 必须立即修改

1. ✅ 补充 LangChain.js 集成设计
2. ✅ 补充 Tauri 插件清单
3. ✅ 补充 LLMConfig / TTSConfig 数据结构
4. ✅ 补充首次启动引导流程
5. ✅ 修改技术选型（视频播放器）

### 10.2 建议调整开发阶段

```
Phase 1: 基础框架 + 设置系统
├── Tauri + React + TS 初始化
├── 基础 UI 框架 (shadcn/ui)
├── 设置页面（LLM/TTS 配置）
├── 视频导入 + 预览
├── SRT 字幕解析
├── FFmpeg 集成
├── 项目保存/加载
└── 快捷键 + 自动保存

Phase 2: LangChain + 脚本生成
├── LangChain.js 集成
├── 多 LLM 提供商支持
├── Prompt 模板系统
├── 剧情分析功能
├── 脚本生成 + 编辑器
├── 时间轴关联
└── 撤销/重做

Phase 3: TTS + 声音克隆
├── TTS 提供商抽象层
├── MiniMax API 集成
├── 角色音频提取 + 波形显示
├── 声音克隆功能
├── 流式 TTS 合成
└── 音色库管理

Phase 4: 视频导出
├── 音画对齐算法
├── 原声处理选项
├── 视频编码导出
├── 单独导出音频/脚本
├── 进度显示 + 系统通知
└── 错误恢复

Phase 5: 优化完善
├── ASS 字幕支持
├── 内嵌字幕提取
├── 深色模式
├── 自动更新
├── 打包分发
└── 性能优化
```

### 10.3 风险提示

| 风险 | 级别 | 说明 |
|------|------|------|
| LangChain.js 版本不稳定 | 中 | 需锁定版本，及时跟进更新 |
| 多模型 prompt 兼容性 | 中 | 不同模型对 prompt 敏感度不同 |
| ASS 字幕复杂度 | 高 | 建议推迟到 Phase 5 |
| 音画对齐精度 | 中 | 需要多次迭代算法 |

---

> 评审完成
> 建议：根据以上评审意见修改 PRD 后再开始开发
