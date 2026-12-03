import { useEffect, useRef, useState } from 'react';
import { Bot, Loader2, RotateCcw, Send } from 'lucide-react';
import { ASSETS } from '../data/careerData';
import type { ChatMessage, LearningRoute, StudentProfile } from '../types';

interface MentorPageProps {
  profile: StudentProfile;
  route: LearningRoute;
  completedStepIds: string[];
  prefilledQuestion: string | null;
  onClearPrefilledQuestion: () => void;
}

function FormattedMentorText({ text }: { text: string }) {
  const blocks = text.split(/\n{2,}/).filter((b) => b.trim().length > 0);
  return (
    <div className="space-y-2.5 text-sm leading-relaxed text-[#221F3B]">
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

export function MentorPage({
  profile,
  route,
  completedStepIds,
  prefilledQuestion,
  onClearPrefilledQuestion,
}: MentorPageProps) {
  const displayName = profile.name.trim() || 'Babu';
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome-msg',
      role: 'model',
      text: `Hi ${displayName}! I'm your CareerOS Mentor. Whether you're exploring ${profile.selectedTopic}, curious about a step on your Route Map, or wondering how to get ready for a hackathon or internship, ask anything—no question is too basic.`,
      timestamp: new Date().toISOString(),
    },
  ]);
  const [inputValue, setInputValue] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [robotImgFailed, setRobotImgFailed] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);

  const nextStep =
    route.steps.find((s) => !completedStepIds.includes(s.id)) ?? route.steps[0];

  const starterQuestions = [
    `What is the best first mini-project for ${profile.selectedTopic}?`,
    nextStep
      ? `Can you explain "${nextStep.title}" in simple, beginner-friendly terms?`
      : `How should I pace myself each week for ${profile.selectedTopic}?`,
    'How can a beginner prepare for a first hackathon or ideathon?',
    'What if I try this topic and decide to switch later?',
  ];

  useEffect(() => {
    if (prefilledQuestion) {
      setInputValue(prefilledQuestion);
      onClearPrefilledQuestion();
      inputRef.current?.focus();
    }
  }, [prefilledQuestion, onClearPrefilledQuestion]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isSending]);

  const sendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || isSending) return;

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: trimmed,
      timestamp: new Date().toISOString(),
    };

    const historyForApi = messages
      .filter((m) => m.id !== 'welcome-msg')
      .map((m) => ({ role: m.role, text: m.text }));

    setMessages((prev) => [...prev, userMsg]);
    setInputValue('');
    setIsSending(true);
    setErrorMessage(null);

    try {
      const completedTitles = route.steps
        .filter((s) => completedStepIds.includes(s.id))
        .map((s) => s.title);

      const response = await fetch('/api/mentor/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          history: historyForApi,
          context: {
            name: displayName,
            course: profile.course,
            topic: profile.selectedTopic,
            completedSteps: completedTitles,
            routeSteps: route.steps.map((s) => s.title),
            quizAnswers: profile.quizAnswers,
          },
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Unable to reach your mentor right now.');
      }

      const mentorMsg: ChatMessage = {
        id: `mentor-${Date.now()}`,
        role: 'model',
        text: data.reply,
        timestamp: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, mentorMsg]);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Something went wrong.';
      setErrorMessage(msg);
    } finally {
      setIsSending(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendMessage(inputValue);
  };

  const handleResetChat = () => {
    setMessages([
      {
        id: 'welcome-msg',
        role: 'model',
        text: `Hi ${displayName}! Fresh start—what would you like to explore about ${profile.selectedTopic} or your next steps?`,
        timestamp: new Date().toISOString(),
      },
    ]);
    setErrorMessage(null);
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="grid gap-6 lg:grid-cols-12 items-start">
        {/* Left Mentor Welcome Card */}
        <aside className="lg:col-span-4 rounded-[24px] clay-lavender p-6 space-y-5">
          <div className="flex items-center gap-4">
            {!robotImgFailed ? (
              <img
                src={ASSETS.mentorRobot}
                alt="Friendly CareerOS AI Mentor robot character"
                referrerPolicy="no-referrer"
                onError={() => setRobotImgFailed(true)}
                className="h-20 w-20 rounded-2xl object-cover shadow-sm border border-white shrink-0"
              />
            ) : (
              <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl clay-mint text-[#8344F6]">
                <Bot className="h-10 w-10" aria-hidden="true" />
              </div>
            )}
            <div>
              <h1 className="font-display text-xl font-bold text-[#221F3B]">
                CareerOS Mentor
              </h1>
              <p className="mt-1 text-xs text-[#5D567C] leading-relaxed">
                Supportive, plain-language guidance tailored to {profile.selectedTopic}.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => inputRef.current?.focus()}
            className="w-full rounded-xl clay-btn-primary px-4 py-3 text-sm font-semibold transition-all"
          >
            Ask your Mentor
          </button>

          <div className="border-t border-white/60 pt-4">
            <p className="text-xs font-semibold text-[#221F3B]">Try asking:</p>
            <div className="mt-2.5 space-y-2">
              {starterQuestions.map((q) => (
                <button
                  key={q}
                  type="button"
                  disabled={isSending}
                  onClick={() => void sendMessage(q)}
                  className="w-full rounded-xl bg-white/80 px-3.5 py-2.5 text-left text-xs text-[#221F3B] shadow-xs hover:bg-white disabled:opacity-50 transition-colors leading-relaxed"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        </aside>

        {/* Right Conversation Workspace */}
        <section className="lg:col-span-8 flex flex-col rounded-[24px] clay-card overflow-hidden min-h-[540px] max-h-[75vh]">
          <div className="flex items-center justify-between gap-4 border-b border-[#E6E0FA] px-5 py-3.5 bg-white/70">
            <div className="text-xs text-[#656082] truncate">
              <span className="font-semibold text-[#221F3B]">Context:</span>{' '}
              <span>{displayName}</span>
              <span aria-hidden="true"> · </span>
              <span>{profile.selectedTopic}</span>
            </div>
            <button
              type="button"
              onClick={handleResetChat}
              className="inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-medium text-[#656082] hover:bg-[#EFEAFF] hover:text-[#221F3B] transition-colors whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              New chat
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            {messages.map((msg) => {
              const isUser = msg.role === 'user';
              return (
                <div
                  key={msg.id}
                  className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-4 py-3.5 ${
                      isUser
                        ? 'clay-btn-primary text-sm leading-relaxed'
                        : 'clay-mint text-[#221F3B]'
                    }`}
                  >
                    {isUser ? (
                      <p className="whitespace-pre-line">{msg.text}</p>
                    ) : (
                      <FormattedMentorText text={msg.text} />
                    )}
                  </div>
                </div>
              );
            })}

            {isSending && (
              <div className="flex justify-start">
                <div className="inline-flex items-center gap-2 rounded-2xl clay-mint px-4 py-3 text-sm text-[#11664C]">
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>Thinking through a helpful answer...</span>
                </div>
              </div>
            )}

            {errorMessage && (
              <div
                role="alert"
                className="rounded-xl clay-pink px-4 py-3 text-xs font-medium text-[#9F1239]"
              >
                {errorMessage}
              </div>
            )}

            <div ref={chatEndRef} />
          </div>

          <form
            onSubmit={handleSubmit}
            className="border-t border-[#E6E0FA] bg-white/70 p-4 flex items-center gap-3"
          >
            <input
              ref={inputRef}
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder={`Ask about ${profile.selectedTopic}, study steps, or opportunities...`}
              aria-label="Ask your Mentor a question"
              className="flex-1 rounded-xl clay-inset px-4 py-3 text-sm text-[#221F3B] placeholder:text-[#8E87A3] focus:border-[#8344F6] focus:outline-none"
            />
            <button
              type="submit"
              disabled={!inputValue.trim() || isSending}
              aria-label="Send message"
              className="inline-flex items-center gap-2 rounded-xl clay-btn-primary px-5 py-3 text-sm font-semibold disabled:opacity-45 transition-all whitespace-nowrap shrink-0"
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
