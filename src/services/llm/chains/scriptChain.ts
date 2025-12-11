import { PromptTemplate } from '@langchain/core/prompts';
import { StringOutputParser } from '@langchain/core/output_parsers';
import type { BaseChatModel } from '@langchain/core/language_models/chat_models';
import type { SubtitleEntry, Scene, NarrationStyle } from '@/types/project';
import { formatTime } from '@/lib/utils';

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

const STYLE_DESCRIPTIONS: Record<
  NarrationStyle,
  { description: string; requirement: string }
> = {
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

export async function generateSceneScript(params: {
  model: BaseChatModel;
  scene: Scene;
  subtitles: SubtitleEntry[];
  movieInfo?: string;
  style: NarrationStyle;
  wordLimit?: number;
  onStream?: (token: string) => void;
}): Promise<string> {
  const {
    model,
    scene,
    subtitles,
    movieInfo,
    style,
    wordLimit = 200,
    onStream,
  } = params;

  const styleInfo = STYLE_DESCRIPTIONS[style];
  const sceneSubtitles = subtitles
    .filter((s) => scene.subtitleIds.includes(s.id))
    .map((s) => s.text)
    .join('\n');

  const prompt = PromptTemplate.fromTemplate(SCRIPT_GENERATION_PROMPT);
  const chain = prompt.pipe(model).pipe(new StringOutputParser());

  const vars = {
    movieInfo: movieInfo || '未提供电影信息',
    startTime: formatTime(scene.startTime),
    endTime: formatTime(scene.endTime),
    originalDialogue: sceneSubtitles || '(无台词)',
    styleDescription: styleInfo.description,
    styleRequirement: styleInfo.requirement,
    wordLimit: wordLimit.toString(),
  };

  if (!onStream) {
    return chain.invoke(vars);
  }

  let result = '';
  for await (const chunk of await chain.stream(vars)) {
    result += chunk;
    onStream(chunk);
  }
  return result;
}

