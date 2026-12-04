import { useEffect, useRef, useState } from 'react';
import {
  Bot,
  Loader2,
  Mic,
  RotateCcw,
  Send,
  Square,
  Volume2,
} from 'lucide-react';
import { ASSETS } from '../data/careerData';
import type { ChatMessage, LearningRoute, StudentProfile } from '../types';

interface BotPageProps {
  profile: StudentProfile;
  route: LearningRoute;
  completedStepIds: string[];
  authToken: string;
  prefilledQuestion: string | null;
  onClearPrefilledQuestion: () => void;
}

function FormattedBotText({ text }: { text: string }) {
  const blocks = text.split(/\n{2,}/).filter((b) => b.trim().length > 0);
  return (
    <div className="space-y-2.5 text-sm leading-relaxed text-[#221F3B] dark:text-[#F4F2FF]">
      {blocks.map((block, idx) => {
        const lines = block.split('\n').map((l) => l.trim());
        const isBulletList = lines.every((l) => l.startsWith('- ') || l.startsWith('* '));
        if (isBulletList) {
          return (
            <ul key={idx} className="list-disc pl-5 space-y-1">
              {lines.map((line, lIdx) => (
                <li key={lIdx}>{line.replace(/^[-*]\s+/, '')}</li>
              ))}
            </ul>
          );
        }
        return (
          <p key={idx} className="whitespace-pre-line">
            {block}
          </p>
        );
      })}
    </div>
  );
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = String(reader.result ?? '');
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error('Failed to read recorded audio.'));
    reader.readAsDataURL(blob);
  });
}

export function BotPage({
  profile,
  route,
  completedStepIds,
  authToken,
  prefilledQuestion,
  onClearPrefilledQuestion,
}: BotPageProps) {
  const displayName = profile.name.trim() || 'Babu';
  const activeTopic = profile.selectedTopic.trim();

  const buildWelcomeText = () =>
    activeTopic
      ? `Hi ${displayName}! I'm MindPath Bot. Whether you want to type or send a voice message about ${activeTopic}, check a step on your Route Map, or prepare for student opportunities, ask anything.`
      : `Hi ${displayName}! I'm MindPath Bot. Type a message or tap the microphone to send a voice question about any subject, study plan, or opportunity.`;

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome-msg',
      role: 'model',
      text: buildWelcomeText(),
      timestamp: new Date().toISOString(),
    },
  ]);
  const [inputValue, setInputValue] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [robotImgFailed, setRobotImgFailed] = useState(false);

  // Voice recording & TTS playback states
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [speakingMessageId, setSpeakingMessageId] = useState<string | null>(null);

  const inputRef = useRef<HTMLInputElement>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const recordingStartRef = useRef<number>(0);
  const activeAudioRef = useRef<HTMLAudioElement | null>(null);

  const nextStep =
    route.steps.find((s) => !completedStepIds.includes(s.id)) ?? route.steps[0];

  const starterQuestions = activeTopic
    ? [
        `What is the best first mini-project for ${activeTopic}?`,
        nextStep
          ? `Can you explain "${nextStep.title}" in simple, beginner-friendly terms?`
          : `How should I pace myself each week for ${activeTopic}?`,
        'How can a beginner prepare for a first hackathon or ideathon?',
        'What if I try this topic and decide to switch later?',
      ]
    : [
        'How can I figure out which subject or career path fits me best?',
        'What kinds of skills are useful in Social Work or community leadership?',
        'How can a beginner prepare for a first hackathon or ideathon?',
        'Can you help me choose a first learning topic to explore?',
      ];

  useEffect(() => {
    setMessages((prev) => {
      if (prev.length === 1 && prev[0].id === 'welcome-msg') {
        return [{ ...prev[0], text: buildWelcomeText() }];
      }
      return prev;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [displayName, activeTopic]);

  useEffect(() => {
    if (prefilledQuestion) {
      setInputValue(prefilledQuestion);
      onClearPrefilledQuestion();
      inputRef.current?.focus();
    }
  }, [prefilledQuestion, onClearPrefilledQuestion]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView?.({ behavior: 'smooth' });
  }, [messages, isSending, isTranscribing]);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
      if (activeAudioRef.current) {
        activeAudioRef.current.pause();
      }
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const sendMessage = async (
    textToSend: string,
    voiceMeta?: { isVoice: boolean; durationSec: number }
  ) => {
    const trimmed = textToSend.trim();
    if (!trimmed || isSending) return;

    const rawTurns = messages.filter((m) => m.id !== 'welcome-msg');
    const historyForApi: Array<{ role: 'user' | 'model'; text: string }> = [];
    for (const turn of rawTurns) {
      const expectedRole = historyForApi.length % 2 === 0 ? 'user' : 'model';
      if (turn.role === expectedRole) {
        historyForApi.push({ role: turn.role, text: turn.text });
      }
    }
    if (historyForApi.length % 2 === 1) {
      historyForApi.pop();
    }

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: trimmed,
      timestamp: new Date().toISOString(),
      isVoice: voiceMeta?.isVoice,
      durationSec: voiceMeta?.durationSec,
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputValue('');
    setIsSending(true);
    setErrorMessage(null);

    try {
      const completedTitles = route.steps
        .filter((s) => completedStepIds.includes(s.id))
        .map((s) => s.title);

      const response = await fetch('/api/bot/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
        },
        body: JSON.stringify({
          message: trimmed,
          history: historyForApi,
          context: {
            name: displayName,
            college: profile.college,
            educationLevel: profile.educationLevel,
            gradeOrYear: profile.gradeOrYear,
            course: profile.course,
            topic: activeTopic || 'Exploring all subjects',
            completedSteps: completedTitles,
            routeSteps: route.steps.map((s) => s.title),
            quizAnswers: profile.quizAnswers,
          },
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Unable to reach MindPath Bot right now.');
      }

      const botMsg: ChatMessage = {
        id: `bot-${Date.now()}`,
        role: 'model',
        text: data.reply,
        timestamp: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, botMsg]);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Something went wrong.';
      setErrorMessage(msg);
      setMessages((prev) => prev.filter((m) => m.id !== userMsg.id));
      setInputValue(trimmed);
    } finally {
      setIsSending(false);
    }
  };

  const stopSpeechPlayback = () => {
    if (activeAudioRef.current) {
      activeAudioRef.current.pause();
      activeAudioRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setSpeakingMessageId(null);
  };

  const handleListenToReply = async (msg: ChatMessage) => {
    if (speakingMessageId === msg.id) {
      stopSpeechPlayback();
      return;
    }
    stopSpeechPlayback();
    setSpeakingMessageId(msg.id);

    try {
      const response = await fetch('/api/bot/tts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
        },
        body: JSON.stringify({ text: msg.text }),
      });

      if (response.ok) {
        const data = await response.json();
        if (data.audioBase64) {
          const audio = new Audio(`data:${data.mimeType || 'audio/wav'};base64,${data.audioBase64}`);
          activeAudioRef.current = audio;
          audio.onended = () => setSpeakingMessageId(null);
          audio.onerror = () => setSpeakingMessageId(null);
          await audio.play();
          return;
        }
      }
      throw new Error('TTS audio unavailable');
    } catch {
      // Browser speech synthesis fallback
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        const utterance = new SpeechSynthesisUtterance(msg.text);
        utterance.onend = () => setSpeakingMessageId(null);
        utterance.onerror = () => setSpeakingMessageId(null);
        window.speechSynthesis.speak(utterance);
      } else {
        setSpeakingMessageId(null);
      }
    }
  };

  const startBrowserSpeechFallback = () => {
    const SpeechRec =
      (window as unknown as { SpeechRecognition?: new () => unknown; webkitSpeechRecognition?: new () => unknown })
        .SpeechRecognition ??
      (window as unknown as { webkitSpeechRecognition?: new () => unknown }).webkitSpeechRecognition;

    if (!SpeechRec) {
      setErrorMessage('Microphone recording is not supported in this browser. You can still type your question below.');
      return;
    }

    const recognition = new SpeechRec() as {
      lang: string;
      interimResults: boolean;
      maxAlternatives: number;
      onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
      onerror: () => void;
      onend: () => void;
      start: () => void;
    };
    recognition.lang = 'en-US';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    setIsRecording(true);
    setErrorMessage(null);

    recognition.onresult = (event) => {
      const spoken = event.results?.[0]?.[0]?.transcript ?? '';
      setIsRecording(false);
      if (spoken.trim()) {
        void sendMessage(spoken.trim(), { isVoice: true, durationSec: 2 });
      }
    };
    recognition.onerror = () => {
      setIsRecording(false);
      setErrorMessage('Could not capture voice input. Please allow microphone access or type your message.');
    };
    recognition.onend = () => {
      setIsRecording(false);
    };
    recognition.start();
  };

  const handleToggleVoiceRecord = async () => {
    if (isRecording) {
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
      if (timerRef.current) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
      }
      setIsRecording(false);
      return;
    }

    setErrorMessage(null);
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      startBrowserSpeechFallback();
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;
      audioChunksRef.current = [];
      recordingStartRef.current = Date.now();
      setRecordingSeconds(0);
      setIsRecording(true);

      timerRef.current = window.setInterval(() => {
        setRecordingSeconds(Math.max(1, Math.round((Date.now() - recordingStartRef.current) / 1000)));
      }, 500);

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        if (timerRef.current) {
          window.clearInterval(timerRef.current);
          timerRef.current = null;
        }
        const durationSec = Math.max(1, Math.round((Date.now() - recordingStartRef.current) / 1000));
        const blob = new Blob(audioChunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        if (blob.size === 0) return;

        setIsTranscribing(true);
        try {
          const audioBase64 = await blobToBase64(blob);
          const response = await fetch('/api/bot/transcribe', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
            },
            body: JSON.stringify({
              audioBase64,
              mimeType: recorder.mimeType || 'audio/webm',
            }),
          });
          const data = await response.json();
          if (!response.ok) {
            throw new Error(data.error || 'Voice transcription failed.');
          }
          await sendMessage(data.transcript, { isVoice: true, durationSec });
        } catch (err) {
          setErrorMessage(
            err instanceof Error
              ? err.message
              : 'Could not transcribe voice message. Please try again or type.'
          );
        } finally {
          setIsTranscribing(false);
          setRecordingSeconds(0);
        }
      };

      recorder.start();
    } catch {
      setIsRecording(false);
      setErrorMessage('Microphone permission was blocked. Please allow microphone access or type your message.');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendMessage(inputValue);
  };

  const handleResetChat = () => {
    stopSpeechPlayback();
    setMessages([
      {
        id: 'welcome-msg',
        role: 'model',
        text: activeTopic
          ? `Hi ${displayName}! Fresh start—ask or send a voice message about ${activeTopic} or your next steps.`
          : `Hi ${displayName}! Fresh start—what subject or career question would you like to explore?`,
        timestamp: new Date().toISOString(),
      },
    ]);
    setErrorMessage(null);
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="grid gap-6 lg:grid-cols-12 items-start">
        {/* Left Bot Welcome Card */}
        <aside className="lg:col-span-4 rounded-[24px] clay-lavender p-6 space-y-5">
          <div className="flex items-center gap-4">
            {!robotImgFailed ? (
              <img
                src={ASSETS.mentorRobot}
                alt="Friendly MindPath Bot character"
                referrerPolicy="no-referrer"
                onError={() => setRobotImgFailed(true)}
                className="h-20 w-20 rounded-2xl object-cover shadow-sm border border-white shrink-0"
              />
            ) : (
              <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl clay-mint text-[#6F31E2]">
                <Bot className="h-10 w-10" aria-hidden="true" />
              </div>
            )}
            <div>
              <h1 className="font-display text-xl font-bold text-[#221F3B] dark:text-[#F4F2FF]">
                MindPath Bot
              </h1>
              <p className="mt-1 text-xs text-[#595375] dark:text-[#C2BCE0] leading-relaxed">
                {activeTopic
                  ? `Text & voice guidance tailored to ${activeTopic}.`
                  : 'Text & voice guidance across all subjects.'}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => inputRef.current?.focus()}
              className="min-h-[44px] rounded-xl clay-btn-primary px-3 py-2.5 text-xs font-semibold transition-all"
            >
              Type question
            </button>
            <button
              type="button"
              onClick={() => void handleToggleVoiceRecord()}
              disabled={isSending || isTranscribing}
              className={`min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-semibold transition-all ${
                isRecording
                  ? 'bg-[#B42318] text-white'
                  : 'clay-mint text-[#11664C] dark:text-[#A7F3D0]'
              }`}
            >
              {isRecording ? (
                <>
                  <Square className="h-3.5 w-3.5" aria-hidden="true" />
                  Stop ({recordingSeconds}s)
                </>
              ) : (
                <>
                  <Mic className="h-3.5 w-3.5" aria-hidden="true" />
                  Voice message
                </>
              )}
            </button>
          </div>

          <div className="border-t border-white/60 dark:border-white/10 pt-4">
            <p className="text-xs font-semibold text-[#221F3B] dark:text-[#F4F2FF]">Try asking:</p>
            <div className="mt-2.5 space-y-2">
              {starterQuestions.map((q) => (
                <button
                  key={q}
                  type="button"
                  disabled={isSending}
                  onClick={() => void sendMessage(q)}
                  className="min-h-[44px] w-full rounded-xl bg-white/85 dark:bg-[#19162E]/85 px-3.5 py-2.5 text-left text-xs text-[#221F3B] dark:text-[#F4F2FF] shadow-xs hover:bg-white dark:hover:bg-[#231F40] disabled:opacity-50 transition-colors leading-relaxed"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        </aside>

        {/* Right Conversation Workspace */}
        <section className="lg:col-span-8 flex flex-col rounded-[24px] clay-card overflow-hidden min-h-[540px] max-h-[75vh]">
          <div className="flex items-center justify-between gap-4 border-b border-[#E6E0FA] dark:border-[#342D5C] px-5 py-3.5 bg-white/70 dark:bg-[#1A1730]">
            <div className="text-xs text-[#595375] dark:text-[#C2BCE0] truncate">
              <span className="font-semibold text-[#221F3B] dark:text-[#F4F2FF]">Context:</span>{' '}
              <span>{displayName}</span>
              <span aria-hidden="true"> · </span>
              <span>{activeTopic || 'Exploring all subjects'}</span>
            </div>
            <button
              type="button"
              onClick={handleResetChat}
              className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-medium text-[#595375] dark:text-[#C2BCE0] hover:bg-[#EFEAFF] dark:hover:bg-[#2A254B] hover:text-[#221F3B] dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              New chat
            </button>
          </div>

          <div
            role="log"
            aria-live="polite"
            aria-label="Conversation with MindPath Bot"
            className="flex-1 overflow-y-auto p-5 space-y-4"
          >
            {messages.map((msg) => {
              const isUser = msg.role === 'user';
              const isSpeaking = speakingMessageId === msg.id;
              return (
                <div
                  key={msg.id}
                  className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-4 py-3.5 ${
                      isUser
                        ? 'clay-btn-primary text-sm leading-relaxed'
                        : 'clay-mint text-[#221F3B] dark:text-[#F4F2FF]'
                    }`}
                  >
                    {isUser ? (
                      <div className="space-y-1">
                        {msg.isVoice && (
                          <div className="flex items-center gap-1.5 text-[11px] font-medium text-white/90">
                            <Mic className="h-3 w-3" aria-hidden="true" />
                            <span>
                              Voice message{msg.durationSec ? ` · ${msg.durationSec}s` : ''}
                            </span>
                          </div>
                        )}
                        <p className="whitespace-pre-line">{msg.text}</p>
                      </div>
                    ) : (
                      <div className="space-y-2.5">
                        <FormattedBotText text={msg.text} />
                        <div className="flex justify-end">
                          <button
                            type="button"
                            onClick={() => void handleListenToReply(msg)}
                            aria-label={isSpeaking ? 'Stop voice playback' : 'Listen to Bot reply'}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-white/75 dark:bg-[#243B34] px-2.5 py-1 text-[11px] font-semibold text-[#11664C] dark:text-[#A7F3D0] hover:bg-white transition-colors"
                          >
                            {isSpeaking ? (
                              <>
                                <Square className="h-3 w-3" aria-hidden="true" />
                                Stop audio
                              </>
                            ) : (
                              <>
                                <Volume2 className="h-3 w-3" aria-hidden="true" />
                                Listen
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}

            {(isSending || isTranscribing) && (
              <div className="flex justify-start" role="status">
                <div className="inline-flex items-center gap-2 rounded-2xl clay-mint px-4 py-3 text-sm text-[#11664C] dark:text-[#A7F3D0]">
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>
                    {isTranscribing
                      ? 'Transcribing your voice message...'
                      : 'MindPath Bot is thinking...'}
                  </span>
                </div>
              </div>
            )}

            {errorMessage && (
              <div
                role="alert"
                className="rounded-xl clay-pink px-4 py-3 text-xs font-semibold text-[#9F1239] dark:text-[#FECDD3]"
              >
                {errorMessage}
              </div>
            )}

            <div ref={chatEndRef} />
          </div>

          <form
            onSubmit={handleSubmit}
            className="border-t border-[#E6E0FA] dark:border-[#342D5C] bg-white/70 dark:bg-[#1A1730] p-4 flex items-center gap-2.5"
          >
            <button
              type="button"
              onClick={() => void handleToggleVoiceRecord()}
              disabled={isSending || isTranscribing}
              aria-label={isRecording ? 'Stop recording voice message' : 'Record voice message'}
              aria-pressed={isRecording}
              className={`min-h-[44px] inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2.5 text-xs font-semibold transition-all shrink-0 ${
                isRecording
                  ? 'bg-[#B42318] text-white'
                  : 'clay-lavender text-[#6F31E2] dark:text-[#DDD6FE]'
              }`}
            >
              {isRecording ? (
                <>
                  <Square className="h-4 w-4" aria-hidden="true" />
                  <span className="tabular-nums">{recordingSeconds}s</span>
                </>
              ) : (
                <Mic className="h-4 w-4" aria-hidden="true" />
              )}
            </button>

            <input
              ref={inputRef}
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder={
                isRecording
                  ? 'Recording voice message... tap stop when finished'
                  : activeTopic
                  ? `Ask MindPath Bot about ${activeTopic}...`
                  : 'Type or record a voice question for MindPath Bot...'
              }
              aria-label="Ask MindPath Bot a question"
              className="min-h-[44px] flex-1 rounded-xl clay-inset px-4 py-3 text-sm text-[#221F3B] dark:text-[#F4F2FF] placeholder:text-[#656082] dark:placeholder:text-[#A59EC6] focus:outline-none"
            />
            <button
              type="submit"
              disabled={!inputValue.trim() || isSending || isRecording}
              aria-label="Send message"
              className="min-h-[44px] inline-flex items-center gap-2 rounded-xl clay-btn-primary px-5 py-3 text-sm font-semibold disabled:opacity-45 transition-all whitespace-nowrap shrink-0"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Send</span>
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
