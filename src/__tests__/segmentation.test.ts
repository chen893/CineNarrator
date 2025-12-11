import { describe, expect, it } from 'vitest';
import { segmentScenes } from '@/lib/segmentation';

describe('segmentScenes', () => {
  it('splits scenes by gap threshold', () => {
    const subtitles = [
      { id: 1, startTime: 0, endTime: 2, text: 'a' },
      { id: 2, startTime: 3, endTime: 4, text: 'b' },
      { id: 3, startTime: 10, endTime: 12, text: 'c' },
    ];
    const scenes = segmentScenes(subtitles as any, {
      minSceneDurationSec: 1,
      maxSceneDurationSec: 100,
      gapThresholdSec: 4,
      mergeGapThresholdSec: 2,
      readingSpeedWpm: 220,
    });
    expect(scenes).toHaveLength(2);
    expect(scenes[0].subtitleIds).toEqual([1, 2]);
    expect(scenes[1].subtitleIds).toEqual([3]);
  });
});

