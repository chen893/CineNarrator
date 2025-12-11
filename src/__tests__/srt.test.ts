import { describe, expect, it } from 'vitest';
import { parseSrt } from '@/services/subtitle/srt';

describe('parseSrt', () => {
  it('parses basic srt blocks', () => {
    const srt = `1
00:00:01,000 --> 00:00:03,500
Hello world

2
00:00:05,000 --> 00:00:07,000
Second line
with wrap
`;
    const entries = parseSrt(srt);
    expect(entries).toHaveLength(2);
    expect(entries[0].startTime).toBeCloseTo(1);
    expect(entries[0].endTime).toBeCloseTo(3.5);
    expect(entries[0].text).toBe('Hello world');
    expect(entries[1].startTime).toBeCloseTo(5);
    expect(entries[1].text).toBe('Second line\nwith wrap');
  });
});

