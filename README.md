# CineNarrator

本项目是一个本地优先的 AI 电影解说视频生成工具（Tauri 2 + React + TypeScript + LangChain.js）。  
通过“导入 → 分析 → 脚本 → 声音 → 导出”的工作流，生成带主角/旁白声音的解说视频。

## 功能（MVP）

- 本地项目管理：新建/打开/删除项目，自动保存
- 视频与字幕导入：支持 MP4/MKV/AVI/MOV + SRT/VTT/ASS
- 场景自动分割：Gap-Based + 最短/最长时长约束
- LLM 解说脚本生成：支持 OpenAI/Anthropic/Deepseek/Qwen（通过 LangChain）
- MiniMax TTS 合成：预设音色合成分段 MP3
- 视频导出：拼接解说音轨并与原视频混音输出 MP4

## 环境准备

1. 安装 Node.js 18+
2. 安装 FFmpeg 6+ 并确保 `ffmpeg` / `ffprobe` 在 PATH 中  
3. 安装 Rust 工具链（用于 Tauri 后端）
   - https://www.rust-lang.org/tools/install
   - Windows 建议安装 MSVC 版本，并安装对应 Visual Studio Build Tools

## 开发运行

```bash
npm install
npm run tauri dev
```

首次启动会进入引导页，配置：

- LLM 提供商/模型/API Key
- MiniMax TTS API Key
- FFmpeg 路径（默认自动检测）

API Key 仅保存到本地加密存储，不会同步/上传。

## 使用流程

1. 首页新建项目
2. 导入页选择视频和字幕
3. 分析页点击“自动分割场景”，必要时手工调整
4. 脚本页选择风格并生成/编辑解说稿
5. 声音页选择 MiniMax 预设音色并合成全部段落
6. 导出页设置原声处理与输出路径，导出视频

## 合规与声明

本工具仅供个人学习研究/合理使用场景。  
请确保对影视内容与声音样本拥有合法授权，禁止将声音克隆能力用于任何违法用途。  
导出内容版权与合规责任由用户承担。

