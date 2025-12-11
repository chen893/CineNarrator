import type { SubtitleEntry, Scene } from '@/types/project';
import type { AnalysisConfig } from '@/types/settings';
import { generateId } from '@/lib/utils';

export function segmentScenes(
  subtitles: SubtitleEntry[],
  config: AnalysisConfig,
  totalDurationSec?: number
): Scene[] {
  const sorted = [...subtitles].sort((a, b) => a.startTime - b.startTime);
  const duration =
    totalDurationSec ??
    (sorted.length > 0 ? sorted[sorted.length - 1].endTime : 0);
  if (sorted.length === 0) {
    return duration > 0 ? fixedWindowSegmentation(duration, 60) : [];
  }

  const densityPer30s = sorted.length / Math.max(1, duration / 30);
  if (densityPer30s < 1) {
    return fixedWindowSegmentation(duration, 60, sorted);
  }

  const rawScenes = gapBasedSegmentation(sorted, config);
  return enforceDurationConstraints(rawScenes, config, sorted);
}

export function gapBasedSegmentation(
  subtitles: SubtitleEntry[],
  config: AnalysisConfig
): Scene[] {
  if (subtitles.length === 0) return [];

  const scenes: Scene[] = [];
  let current: Scene = {
    id: generateId(),
    index: 0,
    startTime: subtitles[0].startTime,
    endTime: subtitles[0].endTime,
    subtitleIds: [subtitles[0].id],
    splitReason: 'auto_gap',
    confidence: 0.8,
    isKeyMoment: false,
  };

  for (let i = 1; i < subtitles.length; i++) {
    const prev = subtitles[i - 1];
    const curr = subtitles[i];
    const gap = curr.startTime - prev.endTime;

    if (gap >= config.gapThresholdSec) {
      scenes.push(current);
      current = {
        id: generateId(),
        index: scenes.length,
        startTime: curr.startTime,
        endTime: curr.endTime,
        subtitleIds: [curr.id],
        splitReason: 'auto_gap',
        confidence: 0.8,
        isKeyMoment: false,
      };
    } else {
      current.endTime = Math.max(current.endTime, curr.endTime);
      current.subtitleIds.push(curr.id);
    }
  }

  scenes.push(current);
  scenes.forEach((s, i) => (s.index = i));
  return scenes;
}

export function fixedWindowSegmentation(
  totalDurationSec: number,
  windowSec: number,
  subtitles: SubtitleEntry[] = []
): Scene[] {
  const scenes: Scene[] = [];
  let start = 0;
  let index = 0;

  while (start < totalDurationSec) {
    const end = Math.min(totalDurationSec, start + windowSec);
    const subtitleIds = subtitles
      .filter((s) => s.startTime < end && s.endTime > start)
      .map((s) => s.id);

    scenes.push({
      id: generateId(),
      index,
      startTime: start,
      endTime: end,
      subtitleIds,
      splitReason: 'fixed_window',
      confidence: 0.5,
      isKeyMoment: false,
    });

    start = end;
    index++;
  }

  return scenes;
}

function enforceDurationConstraints(
  scenes: Scene[],
  config: AnalysisConfig,
  subtitles: SubtitleEntry[]
): Scene[] {
  let adjusted = [...scenes];

  adjusted = mergeShortScenes(adjusted, config);
  adjusted = splitLongScenes(adjusted, config, subtitles);

  adjusted.forEach((s, i) => (s.index = i));
  return adjusted;
}

function mergeShortScenes(scenes: Scene[], config: AnalysisConfig): Scene[] {
  if (scenes.length <= 1) return scenes;
  const result: Scene[] = [];

  for (const scene of scenes) {
    const duration = scene.endTime - scene.startTime;
    if (duration >= config.minSceneDurationSec || result.length === 0) {
      result.push(scene);
      continue;
    }

    const prev = result[result.length - 1];
    prev.endTime = scene.endTime;
    prev.subtitleIds.push(...scene.subtitleIds);
    prev.splitReason = 'auto_gap';
    prev.confidence = Math.max(prev.confidence ?? 0.8, scene.confidence ?? 0.8);
  }

  return result;
}

function splitLongScenes(
  scenes: Scene[],
  config: AnalysisConfig,
  subtitles: SubtitleEntry[]
): Scene[] {
  const result: Scene[] = [];

  for (const scene of scenes) {
    const duration = scene.endTime - scene.startTime;
    if (duration <= config.maxSceneDurationSec) {
      result.push(scene);
      continue;
    }

    let start = scene.startTime;
    while (start < scene.endTime) {
      const end = Math.min(scene.endTime, start + config.maxSceneDurationSec);
      const subtitleIds = subtitles
        .filter((s) => s.startTime < end && s.endTime > start)
        .map((s) => s.id);

      result.push({
        id: generateId(),
        index: result.length,
        startTime: start,
        endTime: end,
        subtitleIds,
        splitReason: 'fixed_window',
        confidence: 0.6,
        isKeyMoment: false,
      });

      start = end;
    }
  }

  return result;
}
