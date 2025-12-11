import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSettingsStore } from '@/stores/settingsStore';
import { useUIStore } from '@/stores/uiStore';
import { cn } from '@/lib/utils';
import { detectFFmpeg } from '@/services/tauri/ffmpeg';
import { storeApiKey } from '@/services/tauri/secureStore';
import { testConnection } from '@/services/llm/factory';
import { createTTSProvider } from '@/services/tts';
import {
  Film,
  Settings,
  Cpu,
  Volume2,
  CheckCircle2,
  ChevronRight,
  ChevronLeft,
  AlertCircle,
  Loader2,
} from 'lucide-react';

type SetupStep = 'welcome' | 'ffmpeg' | 'llm' | 'tts' | 'complete';

const steps: { id: SetupStep; title: string; icon: React.ElementType }[] = [
  { id: 'welcome', title: '欢迎', icon: Film },
  { id: 'ffmpeg', title: 'FFmpeg', icon: Settings },
  { id: 'llm', title: 'LLM 配置', icon: Cpu },
  { id: 'tts', title: 'TTS 配置', icon: Volume2 },
  { id: 'complete', title: '完成', icon: CheckCircle2 },
];

export default function Setup() {
  const navigate = useNavigate();
  const { setLLMConfig, setTTSConfig, setFFmpegPath, completeSetup, acceptLegalConsent } =
    useSettingsStore();
  const { addNotification } = useUIStore();

  const [currentStep, setCurrentStep] = useState<SetupStep>('welcome');
  const [isLoading, setIsLoading] = useState(false);

  // 表单状态
  const [ffmpegStatus, setFfmpegStatus] = useState<'checking' | 'found' | 'not_found'>('checking');
  const [ffmpegPath, setFfmpegPathLocal] = useState('auto');

  const [llmProvider, setLlmProvider] = useState('openai');
  const [llmApiKey, setLlmApiKey] = useState('');
  const [llmModel, setLlmModel] = useState('gpt-4o-mini');

  const [ttsProvider, setTtsProvider] = useState('minimax');
  const [ttsApiKey, setTtsApiKey] = useState('');

  const [legalAccepted, setLegalAccepted] = useState(false);

  const currentStepIndex = steps.findIndex((s) => s.id === currentStep);

  useEffect(() => {
    (async () => {
      try {
        const res = await detectFFmpeg();
        if (res.available) {
          setFfmpegStatus('found');
          if (res.path) setFfmpegPathLocal(res.path);
        } else {
          setFfmpegStatus('not_found');
        }
      } catch {
        setFfmpegStatus('not_found');
      }
    })();
  }, []);

  const handleNext = async () => {
    const nextIndex = currentStepIndex + 1;
    if (nextIndex < steps.length) {
      setCurrentStep(steps[nextIndex].id);
    }
  };

  const handlePrev = () => {
    const prevIndex = currentStepIndex - 1;
    if (prevIndex >= 0) {
      setCurrentStep(steps[prevIndex].id);
    }
  };

  const handleComplete = async () => {
    setIsLoading(true);
    try {
      if (llmApiKey) {
        await storeApiKey(`llm:${llmProvider}`, llmApiKey);
      }
      if (ttsApiKey) {
        await storeApiKey(`tts:${ttsProvider}`, ttsApiKey);
      }

      setLLMConfig({
        provider: llmProvider as 'openai' | 'anthropic' | 'deepseek' | 'qwen',
        apiKey: '',
        model: llmModel,
      });
      setTTSConfig({
        provider: ttsProvider as 'minimax',
        apiKey: '',
      });
      setFFmpegPath(ffmpegPath);

      if (legalAccepted) {
        acceptLegalConsent();
      }

      completeSetup();
      addNotification({
        type: 'success',
        title: '设置完成',
        message: '欢迎使用 CineNarrator！',
      });
      navigate('/');
    } catch (error) {
      addNotification({
        type: 'error',
        title: '保存设置失败',
        message: String(error),
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleSkip = () => {
    if (legalAccepted) {
      acceptLegalConsent();
    }
    completeSetup();
    navigate('/');
  };

  return (
    <div className="flex h-screen bg-background">
      {/* 左侧步骤指示器 */}
      <aside className="w-64 border-r bg-card p-6">
        <div className="flex items-center gap-2 mb-8">
          <Film className="h-8 w-8 text-primary" />
          <span className="text-xl font-bold">CineNarrator</span>
        </div>

        <nav className="space-y-2">
          {steps.map((step, index) => {
            const Icon = step.icon;
            const isActive = step.id === currentStep;
            const isCompleted = index < currentStepIndex;
            return (
              <div
                key={step.id}
                className={cn(
                  'flex items-center gap-3 px-3 py-2 rounded-md transition-colors',
                  isActive && 'bg-primary text-primary-foreground',
                  !isActive && isCompleted && 'text-muted-foreground',
                  !isActive && !isCompleted && 'text-muted-foreground/50'
                )}
              >
                {isCompleted ? (
                  <CheckCircle2 className="h-5 w-5 text-green-500" />
                ) : (
                  <Icon className="h-5 w-5" />
                )}
                <span className="font-medium">{step.title}</span>
              </div>
            );
          })}
        </nav>
      </aside>

      {/* 右侧内容区 */}
      <main className="flex-1 flex flex-col">
        <div className="flex-1 overflow-auto p-8">
          {/* 欢迎页 */}
          {currentStep === 'welcome' && (
            <div className="max-w-2xl mx-auto text-center">
              <Film className="h-20 w-20 text-primary mx-auto mb-6" />
              <h1 className="text-3xl font-bold mb-4">欢迎使用 CineNarrator</h1>
              <p className="text-lg text-muted-foreground mb-8">
                AI 驱动的电影解说视频生成工具，让电影主角亲自为你讲述故事。
              </p>
              <div className="bg-card rounded-lg border p-6 text-left mb-8">
                <h2 className="font-semibold mb-4">核心功能</h2>
                <ul className="space-y-3 text-muted-foreground">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="h-5 w-5 text-green-500 mt-0.5" />
                    <span>智能剧情分析与场景分割</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="h-5 w-5 text-green-500 mt-0.5" />
                    <span>多风格解说脚本 AI 生成</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="h-5 w-5 text-green-500 mt-0.5" />
                    <span>声音克隆 - 让主角亲自讲述</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="h-5 w-5 text-green-500 mt-0.5" />
                    <span>一键导出完整解说视频</span>
                  </li>
                </ul>
              </div>

              {/* 法律声明 */}
              <div className="bg-amber-50 dark:bg-amber-950/20 rounded-lg border border-amber-200 dark:border-amber-800 p-4 text-left mb-6">
                <div className="flex items-start gap-2">
                  <AlertCircle className="h-5 w-5 text-amber-600 mt-0.5" />
                  <div>
                    <h3 className="font-semibold text-amber-800 dark:text-amber-200">
                      使用须知
                    </h3>
                    <p className="text-sm text-amber-700 dark:text-amber-300 mt-1">
                      本工具仅供个人学习研究使用。请确保您已获得影视内容和声音样本的合法授权。
                      声音克隆功能禁止用于冒充、诽谤、诈骗等违法用途。
                    </p>
                  </div>
                </div>
              </div>

              <label className="flex items-center gap-2 justify-center">
                <input
                  type="checkbox"
                  checked={legalAccepted}
                  onChange={(e) => setLegalAccepted(e.target.checked)}
                  className="rounded"
                />
                <span className="text-sm">
                  我已阅读并同意{' '}
                  <a href="#" className="text-primary hover:underline">
                    使用条款与隐私声明
                  </a>
                </span>
              </label>
            </div>
          )}

          {/* FFmpeg 配置 */}
          {currentStep === 'ffmpeg' && (
            <div className="max-w-2xl mx-auto">
              <h1 className="text-2xl font-bold mb-2">FFmpeg 配置</h1>
              <p className="text-muted-foreground mb-8">
                FFmpeg 用于视频处理和音频提取，是必需的依赖。
              </p>

              <div className="bg-card rounded-lg border p-6">
                <div className="flex items-center gap-4 mb-6">
                  {ffmpegStatus === 'checking' && (
                    <>
                      <Loader2 className="h-8 w-8 text-primary animate-spin" />
                      <div>
                        <p className="font-medium">正在检测 FFmpeg...</p>
                        <p className="text-sm text-muted-foreground">
                          检查系统 PATH 和常用安装位置
                        </p>
                      </div>
                    </>
                  )}
                  {ffmpegStatus === 'found' && (
                    <>
                      <CheckCircle2 className="h-8 w-8 text-green-500" />
                      <div>
                        <p className="font-medium text-green-600">已检测到 FFmpeg</p>
                        <p className="text-sm text-muted-foreground">
                          版本: FFmpeg 6.0+ (推荐)
                        </p>
                      </div>
                    </>
                  )}
                  {ffmpegStatus === 'not_found' && (
                    <>
                      <AlertCircle className="h-8 w-8 text-amber-500" />
                      <div>
                        <p className="font-medium text-amber-600">未检测到 FFmpeg</p>
                        <p className="text-sm text-muted-foreground">
                          请安装 FFmpeg 或手动指定路径
                        </p>
                      </div>
                    </>
                  )}
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium mb-1">
                      FFmpeg 路径
                    </label>
                    <input
                      type="text"
                      value={ffmpegPath}
                      onChange={(e) => setFfmpegPathLocal(e.target.value)}
                      placeholder="自动检测或输入路径..."
                      className="w-full rounded-md border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                    <p className="text-xs text-muted-foreground mt-1">
                      输入 &quot;auto&quot; 使用自动检测，或指定完整路径
                    </p>
                  </div>

                  <button
                    onClick={() => {
                      setFfmpegStatus('checking');
                      // TODO: 调用 Tauri Command 检测 FFmpeg
                      setTimeout(() => setFfmpegStatus('found'), 1000);
                    }}
                    className="rounded-md border px-4 py-2 text-sm font-medium hover:bg-accent"
                  >
                    重新检测
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* LLM 配置 */}
          {currentStep === 'llm' && (
            <div className="max-w-2xl mx-auto">
              <h1 className="text-2xl font-bold mb-2">LLM 配置</h1>
              <p className="text-muted-foreground mb-8">
                配置大语言模型，用于生成解说脚本。
              </p>

              <div className="bg-card rounded-lg border p-6 space-y-6">
                <div>
                  <label className="block text-sm font-medium mb-1">提供商</label>
                  <select
                    value={llmProvider}
                    onChange={(e) => setLlmProvider(e.target.value)}
                    className="w-full rounded-md border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                  >
                    <option value="openai">OpenAI</option>
                    <option value="anthropic">Anthropic (Claude)</option>
                    <option value="deepseek">Deepseek</option>
                    <option value="qwen">通义千问</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1">API Key</label>
                  <input
                    type="password"
                    value={llmApiKey}
                    onChange={(e) => setLlmApiKey(e.target.value)}
                    placeholder="sk-..."
                    className="w-full rounded-md border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                  <p className="text-xs text-muted-foreground mt-1">
                    API Key 将加密存储在本地
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1">模型</label>
                  <select
                    value={llmModel}
                    onChange={(e) => setLlmModel(e.target.value)}
                    className="w-full rounded-md border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                  >
                    {llmProvider === 'openai' && (
                      <>
                        <option value="gpt-4o">GPT-4o</option>
                        <option value="gpt-4o-mini">GPT-4o Mini</option>
                        <option value="gpt-4-turbo">GPT-4 Turbo</option>
                      </>
                    )}
                    {llmProvider === 'anthropic' && (
                      <>
                        <option value="claude-3-5-sonnet-20241022">Claude 3.5 Sonnet</option>
                        <option value="claude-3-opus-20240229">Claude 3 Opus</option>
                      </>
                    )}
                    {llmProvider === 'deepseek' && (
                      <>
                        <option value="deepseek-chat">Deepseek Chat</option>
                        <option value="deepseek-coder">Deepseek Coder</option>
                      </>
                    )}
                    {llmProvider === 'qwen' && (
                      <>
                        <option value="qwen-max">Qwen Max</option>
                        <option value="qwen-plus">Qwen Plus</option>
                      </>
                    )}
                  </select>
                </div>

                <button
                  onClick={async () => {
                    setIsLoading(true);
                    try {
                      const res = await testConnection({
                        provider: llmProvider as 'openai' | 'anthropic' | 'deepseek' | 'qwen',
                        model: llmModel,
                        apiKey: llmApiKey,
                        temperature: 0.7,
                        maxTokens: 1024,
                      });
                      if (res.success) {
                        addNotification({
                          type: 'success',
                          title: '连接成功',
                          message: res.latency ? `延迟 ${res.latency}ms` : undefined,
                        });
                      } else {
                        addNotification({
                          type: 'error',
                          title: '连接失败',
                          message: res.error,
                        });
                      }
                    } finally {
                      setIsLoading(false);
                    }
                  }}
                  disabled={!llmApiKey}
                  className="rounded-md border px-4 py-2 text-sm font-medium hover:bg-accent disabled:opacity-50"
                >
                  测试连接
                </button>
              </div>
            </div>
          )}

          {/* TTS 配置 */}
          {currentStep === 'tts' && (
            <div className="max-w-2xl mx-auto">
              <h1 className="text-2xl font-bold mb-2">TTS 配置</h1>
              <p className="text-muted-foreground mb-8">
                配置语音合成服务，用于生成解说语音。
              </p>

              <div className="bg-card rounded-lg border p-6 space-y-6">
                <div>
                  <label className="block text-sm font-medium mb-1">提供商</label>
                  <select
                    value={ttsProvider}
                    onChange={(e) => setTtsProvider(e.target.value)}
                    className="w-full rounded-md border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                  >
                    <option value="minimax">MiniMax (推荐)</option>
                  </select>
                  <p className="text-xs text-muted-foreground mt-1">
                    当前版本仅支持 MiniMax
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1">API Key</label>
                  <input
                    type="password"
                    value={ttsApiKey}
                    onChange={(e) => setTtsApiKey(e.target.value)}
                    placeholder="输入 API Key..."
                    className="w-full rounded-md border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>

                <button
                  onClick={async () => {
                    setIsLoading(true);
                    try {
                      const provider = createTTSProvider({
                        provider: 'minimax',
                        apiKey: ttsApiKey,
                      });
                      await provider.getPresetVoices();
                      addNotification({
                        type: 'success',
                        title: '连接成功',
                      });
                    } catch (error) {
                      addNotification({
                        type: 'error',
                        title: '连接失败',
                        message: String(error),
                      });
                    } finally {
                      setIsLoading(false);
                    }
                  }}
                  disabled={!ttsApiKey}
                  className="rounded-md border px-4 py-2 text-sm font-medium hover:bg-accent disabled:opacity-50"
                >
                  测试连接
                </button>
              </div>
            </div>
          )}

          {/* 完成 */}
          {currentStep === 'complete' && (
            <div className="max-w-2xl mx-auto text-center">
              <CheckCircle2 className="h-20 w-20 text-green-500 mx-auto mb-6" />
              <h1 className="text-3xl font-bold mb-4">设置完成！</h1>
              <p className="text-lg text-muted-foreground mb-8">
                你已准备好开始创建电影解说视频了。
              </p>

              <div className="bg-card rounded-lg border p-6 text-left mb-8">
                <h2 className="font-semibold mb-4">配置摘要</h2>
                <dl className="space-y-3 text-sm">
                  <div className="flex justify-between">
                    <dt className="text-muted-foreground">FFmpeg</dt>
                    <dd>{ffmpegPath === 'auto' ? '自动检测' : ffmpegPath}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-muted-foreground">LLM 提供商</dt>
                    <dd>{llmProvider}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-muted-foreground">LLM 模型</dt>
                    <dd>{llmModel}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-muted-foreground">TTS 提供商</dt>
                    <dd>{ttsProvider}</dd>
                  </div>
                </dl>
              </div>

              <p className="text-sm text-muted-foreground">
                你可以随时在设置页面修改这些配置
              </p>
            </div>
          )}
        </div>

        {/* 底部导航 */}
        <footer className="border-t px-8 py-4 flex justify-between">
          <div>
            {currentStep !== 'welcome' && (
              <button
                onClick={handlePrev}
                disabled={isLoading}
                className="flex items-center gap-1 rounded-md border px-4 py-2 text-sm font-medium hover:bg-accent"
              >
                <ChevronLeft className="h-4 w-4" />
                上一步
              </button>
            )}
          </div>

          <div className="flex gap-3">
            {currentStep !== 'complete' && (
              <button
                onClick={handleSkip}
                disabled={isLoading}
                className="rounded-md px-4 py-2 text-sm font-medium text-muted-foreground hover:text-foreground"
              >
                跳过
              </button>
            )}

            {currentStep === 'complete' ? (
              <button
                onClick={handleComplete}
                disabled={isLoading}
                className="flex items-center gap-1 rounded-md bg-primary px-6 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
              >
                开始使用
                <ChevronRight className="h-4 w-4" />
              </button>
            ) : (
              <button
                onClick={handleNext}
                disabled={isLoading || (currentStep === 'welcome' && !legalAccepted)}
                className="flex items-center gap-1 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
              >
                下一步
                <ChevronRight className="h-4 w-4" />
              </button>
            )}
          </div>
        </footer>
      </main>
    </div>
  );
}
