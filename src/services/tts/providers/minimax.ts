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

    return new Promise((resolve, reject) => {
      const ws = new WebSocket(
        `wss://api.minimaxi.com/ws/v1/t2a_v2?token=${encodeURIComponent(this.apiKey)}`
      );

      const audioChunks: ArrayBuffer[] = [];

      ws.onmessage = (event) => {
        const response = JSON.parse(event.data as string);

        if (response.event === 'connected_success') {
          ws.send(
            JSON.stringify({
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
            })
          );
        }

        if (response.event === 'task_started') {
          ws.send(
            JSON.stringify({
              event: 'task_continue',
              text,
            })
          );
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

      ws.onerror = (err) => reject(err);
    });
  }

  async cloneVoice(params: {
    audioBuffer: ArrayBuffer;
    referenceText: string;
    voiceId: string;
  }): Promise<{ voiceId: string }> {
    const formData = new FormData();
    formData.append('file', new Blob([params.audioBuffer]), 'reference.mp3');
    formData.append('purpose', 'voice_clone');

    const uploadRes = await fetch('https://api.minimaxi.com/v1/files/upload', {
      method: 'POST',
      headers: { Authorization: `Bearer ${this.apiKey}` },
      body: formData,
    });
    if (!uploadRes.ok) {
      throw new Error(`Upload failed: ${uploadRes.status}`);
    }
    const { file } = await uploadRes.json();

    const cloneRes = await fetch('https://api.minimaxi.com/v1/voice_clone', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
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
    if (!cloneRes.ok) {
      throw new Error(`Clone failed: ${cloneRes.status}`);
    }
    await cloneRes.json();
    return { voiceId: params.voiceId };
  }

  async getPresetVoices() {
    return [
      { id: 'male-qn-qingse', name: '青涩青年音' },
      { id: 'female-shaonv', name: '少女音' },
      { id: 'male-qn-jingying', name: '精英青年音' },
      { id: 'female-yujie', name: '御姐音' },
      { id: 'male-chengshu', name: '成熟男声' },
      { id: 'female-wenrou', name: '温柔女声' },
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

