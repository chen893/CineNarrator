import jschardet from 'jschardet';
import type { SubtitleAsset, SubtitleEntry } from '@/types/project';
import { readFile } from '@/services/tauri/fileOps';
import { parseTime } from '@/lib/utils';

export async function loadSubtitleFile(path: string): Promise<SubtitleAsset> {
  const bytes = await readFile(path);
  const detectRes = jschardet.detect(bytes);
  const encoding = normalizeEncoding(detectRes.encoding);
  const decoder = new TextDecoder(encoding);
  const text = decoder.decode(bytes);
  const filename = path.split(/[\\/]/).pop() || 'subtitle';
  const format = filename.toLowerCase().endsWith('.vtt')
    ? 'vtt'
    : filename.toLowerCase().endsWith('.ass')
      ? 'ass'
      : 'srt';

  const entries = format === 'vtt' ? parseVtt(text) : parseSrt(text);

  return {
    path,
    filename,
    format,
    encoding,
    entries,
  };
}

export function parseSrt(content: string): SubtitleEntry[] {
  const blocks = content
    .replace(/\r\n/g, '\n')
    .split(/\n{2,}/)
    .map((b) => b.trim())
    .filter(Boolean);

  const entries: SubtitleEntry[] = [];

  for (const block of blocks) {
    const lines = block.split('\n').filter(Boolean);
    if (lines.length < 2) continue;

    const timeLineIndex = /^\d+$/.test(lines[0].trim()) ? 1 : 0;
    const timeLine = lines[timeLineIndex];
    const match = timeLine.match(
      /(\d{1,2}:\d{2}:\d{2}[,\.]\d{1,3}|\d{1,2}:\d{2}[,\.]\d{1,3})\s*-->\s*(\d{1,2}:\d{2}:\d{2}[,\.]\d{1,3}|\d{1,2}:\d{2}[,\.]\d{1,3})/
    );
    if (!match) continue;

    const startTime = parseTime(match[1]);
    const endTime = parseTime(match[2]);
    const text = lines.slice(timeLineIndex + 1).join('\n').trim();

    entries.push({
      id: entries.length + 1,
      startTime,
      endTime,
      text,
    });
  }

  return entries;
}

export function parseVtt(content: string): SubtitleEntry[] {
  const lines = content.replace(/\r\n/g, '\n').split('\n');
  const entries: SubtitleEntry[] = [];

  let i = 0;
  while (i < lines.length) {
    const line = lines[i].trim();
    if (!line || line.startsWith('WEBVTT')) {
      i++;
      continue;
    }

    const timeMatch = line.match(
      /(\d{1,2}:\d{2}:\d{2}[,\.]\d{1,3}|\d{1,2}:\d{2}[,\.]\d{1,3})\s*-->\s*(\d{1,2}:\d{2}:\d{2}[,\.]\d{1,3}|\d{1,2}:\d{2}[,\.]\d{1,3})/
    );
    if (!timeMatch) {
      i++;
      continue;
    }

    const startTime = parseTime(timeMatch[1]);
    const endTime = parseTime(timeMatch[2]);
    i++;

    const textLines: string[] = [];
    while (i < lines.length && lines[i].trim()) {
      textLines.push(lines[i]);
      i++;
    }

    entries.push({
      id: entries.length + 1,
      startTime,
      endTime,
      text: textLines.join('\n').trim(),
    });

    i++;
  }

  return entries;
}

function normalizeEncoding(encoding: string | null): string {
  if (!encoding) return 'utf-8';
  const e = encoding.toLowerCase();
  if (e.includes('utf')) return 'utf-8';
  if (e.includes('gb')) return 'gbk';
  if (e.includes('big5')) return 'big5';
  return 'utf-8';
}

