import { MessageCircle, Send, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import type { ChatMessage } from '../types/shop.ts';

interface AiAdvisorDrawerProps {
  isOpen: boolean;
  initialQuestion?: string | null;
  onOpen: () => void;
  onClose: () => void;
  onClearInitialQuestion: () => void;
}

const STARTER_QUESTIONS = [
  'برای آرامش اعصاب و خواب بهتر چه دمنوشی مناسب است؟',
  'طبع بابونه و گل‌گاوزبان چیست؟',
  'برای تقویت سیستم تنفسی چه گیاهی پیشنهاد می‌کنید؟',
];

export function AiAdvisorDrawer({
  isOpen,
  initialQuestion,
  onOpen,
  onClose,
  onClearInitialQuestion,
}: AiAdvisorDrawerProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      sender: 'bot',
      text: 'سلام! من حکیم‌یار هستم. می‌توانید درباره طبع گیاهان دارویی، خواص دمنوش‌ها یا انتخاب محصول متناسب با مزاج‌تان از من بپرسید.',
    },
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      inputRef.current?.focus();
    }
  }, [isOpen]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || isLoading) return;

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text: trimmed,
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setIsLoading(true);

    try {
      const response = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: trimmed }),
      });

      const data = (await response.json()) as {
        success?: boolean;
        reply?: string;
        message?: string;
      };

      if (!response.ok || !data.success || !data.reply) {
        throw new Error(
          data.message || 'پاسخی از دستیار هوشمند دریافت نشد.'
        );
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `bot-${Date.now()}`,
          sender: 'bot',
          text: data.reply!,
        },
      ]);
    } catch (error) {
      const errorText =
        error instanceof Error
          ? error.message
          : 'ارتباط با دستیار هوشمند برقرار نشد.';

      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          sender: 'bot',
          text: errorText,
          isError: true,
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen && initialQuestion) {
      void sendMessage(`درباره خواص، طبع و روش مصرف «${initialQuestion}» توضیح بده.`);
      onClearInitialQuestion();
    }
  }, [isOpen, initialQuestion, onClearInitialQuestion]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendMessage(input);
  };

  return (
    <>
      {!isOpen && (
        <button
          type="button"
          onClick={onOpen}
          aria-label="باز کردن دستیار هوشمند عطاری"
          className="fixed bottom-5 left-5 z-40 inline-flex items-center gap-2 px-4 py-3 text-sm font-semibold text-white bg-[#23422A] rounded-full shadow-lg hover:bg-[#2F5939] transition-transform hover:-translate-y-0.5 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#23422A]"
        >
          <MessageCircle className="w-4 h-4" aria-hidden="true" />
          <span>مشاوره عطار</span>
        </button>
      )}

      {isOpen && (
        <aside
          role="dialog"
          aria-modal="false"
          aria-label="گفتگو با حکیم‌یار، مشاور هوشمند عطاری"
          className="fixed bottom-5 left-5 z-50 w-[380px] max-w-[calc(100vw-2rem)] h-[520px] max-h-[calc(100vh-3rem)] bg-white border border-[#DFD5C5] rounded-2xl shadow-2xl flex flex-col overflow-hidden"
        >
          <div className="px-4 py-3.5 bg-[#23422A] text-white flex items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold">حکیم‌یار</h2>
              <p className="text-xs text-[#D3E3D6]">
                مشاور هوشمند گیاهان دارویی و طب سنتی
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="بستن پنجره گفتگو"
              className="p-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 bg-[#FAF7F2] space-y-3">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${
                  msg.sender === 'user' ? 'justify-end' : 'justify-start'
                }`}
              >
                <div
                  className={`max-w-[85%] px-3.5 py-2.5 rounded-xl text-sm leading-relaxed whitespace-pre-wrap ${
                    msg.sender === 'user'
                      ? 'bg-[#6B4E35] text-white'
                      : msg.isError
                        ? 'bg-[#FDF1EF] text-[#8F291E] border border-[#ECC8C3]'
                        : 'bg-white text-[#26201B] border border-[#E5DDD0]'
                  }`}
                >
                  {msg.text}
                </div>
              </div>
            ))}

            {messages.length === 1 && !isLoading && (
              <div className="pt-2 space-y-1.5">
                <p className="text-xs text-[#6B5D52]">پیشنهاد برای شروع:</p>
                {STARTER_QUESTIONS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => void sendMessage(q)}
                    className="block w-full text-right text-xs px-3 py-2 rounded-lg bg-[#F2ECE1] text-[#3F352C] hover:bg-[#E7DEC8] transition-colors cursor-pointer"
                  >
                    {q}
                  </button>
                ))}
              </div>
            )}

            {isLoading && (
              <div className="flex justify-start">
                <div className="px-3.5 py-2.5 rounded-xl text-xs text-[#5A4E44] bg-white border border-[#E5DDD0]">
                  در حال تایپ...
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          <form
            onSubmit={handleSubmit}
            className="p-3 bg-white border-t border-[#E5DDD0] flex items-center gap-2"
          >
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={isLoading}
              placeholder="سوال خود را درباره گیاهان بپرسید..."
              className="flex-1 px-3 py-2 text-sm bg-[#FAF7F2] border border-[#DDD3C4] rounded-lg focus:outline-none focus:border-[#23422A]"
            />
            <button
              type="submit"
              disabled={isLoading || !input.trim()}
              aria-label="ارسال پیام"
              className="px-3.5 py-2 bg-[#23422A] text-white rounded-lg hover:bg-[#2F5939] disabled:opacity-50 cursor-pointer transition-colors inline-flex items-center gap-1.5 text-sm font-medium"
            >
              <Send className="w-4 h-4" aria-hidden="true" />
              <span>ارسال</span>
            </button>
          </form>
        </aside>
      )}
    </>
  );
}
