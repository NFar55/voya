"use client";

import React, { useState, useRef, useEffect } from "react";
import { Sparkles, Send, Paperclip, Mic, MessageSquare } from "lucide-react";

interface ChatPanelProps {
  mode?: "chat" | "proactive";
  /** Compact summary of the current trip, passed to the model as context. */
  tripContext?: string;
}

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

const GREETING =
  "Hi! I'm your travel assistant. Ask me anything about your itinerary — restaurant picks, timing between stops, what to pack, or tweaks to your days.";

// One-tap prompt for the "Suggest experiences" quick action.
const SUGGEST_EXPERIENCES_PROMPT =
  "Suggest 5 experiences, events, or cultural activities to add to my trip — things like museums, neighborhoods to wander, viewpoints, live music, walking tours, or unique local experiences.";

export default function ChatPanel({ mode = "chat", tripContext }: ChatPanelProps) {
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([
    { role: "assistant", content: GREETING },
  ]);
  const [isStreaming, setIsStreaming] = useState(false);

  const scrollRef = useRef<HTMLDivElement>(null);

  // Keep the conversation pinned to the latest message as it streams in.
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages]);

  const sendMessage = async (raw: string) => {
    const text = raw.trim();
    if (!text || isStreaming) return;

    const nextMessages: ChatMessage[] = [...messages, { role: "user", content: text }];
    // Append the user turn plus an empty assistant turn we'll stream into.
    setMessages([...nextMessages, { role: "assistant", content: "" }]);
    setMessage("");
    setIsStreaming(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: nextMessages, tripContext }),
      });

      if (!res.ok || !res.body) {
        const detail = await res.text().catch(() => "");
        throw new Error(detail || `Request failed (${res.status})`);
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let acc = "";
      // Read the plain-text token stream and grow the last assistant bubble.
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        acc += decoder.decode(value, { stream: true });
        setMessages((prev) => {
          const copy = [...prev];
          copy[copy.length - 1] = { role: "assistant", content: acc };
          return copy;
        });
      }

      // Guard against an empty completion.
      if (!acc.trim()) {
        setMessages((prev) => {
          const copy = [...prev];
          copy[copy.length - 1] = {
            role: "assistant",
            content: "Hmm, I didn't catch that — could you try rephrasing?",
          };
          return copy;
        });
      }
    } catch (err) {
      const detail = err instanceof Error ? err.message : "Something went wrong.";
      setMessages((prev) => {
        const copy = [...prev];
        copy[copy.length - 1] = {
          role: "assistant",
          content: `Sorry — I couldn't reach the assistant. (${detail})`,
        };
        return copy;
      });
    } finally {
      setIsStreaming(false);
    }
  };

  const handleSend = () => sendMessage(message);

  if (mode === "proactive") {
    return (
      <aside className="flex flex-col h-full bg-surface-muted border-l border-warm-100 animate-slide-in-right">
        {/* ── Header ── */}
        <div className="flex flex-col px-5 py-4 border-b border-warm-100/80">
          <h2 className="text-base font-serif text-warm-900">
            AI Assistant
          </h2>
          <span className="text-2xs tracking-editorial uppercase text-warm-400 mt-0.5">
            PROACTIVE PLANNING
          </span>
        </div>

        {/* ── Suggestion content area ── */}
        <div className="flex-1 overflow-y-auto scrollbar-thin px-5 py-5 space-y-4">
          <div className="bg-surface rounded-xl p-5 border border-warm-100 shadow-card space-y-3">
            <div className="flex items-center gap-2 text-emerald-600">
              <MessageSquare size={16} className="shrink-0" />
              <span className="text-2xs font-semibold tracking-editorial uppercase">
                SUGGESTION
              </span>
            </div>

            <p className="text-sm text-warm-800 leading-relaxed font-sans">
              Based on current flight trends, booking your Naples transfer 45 days in advance can save you 20%.
            </p>

            <button className="text-brand-500 hover:text-brand-600 font-medium text-sm transition-colors pt-1 block text-left">
              New Suggestion
            </button>
          </div>
        </div>
      </aside>
    );
  }

  return (
    <aside className="flex flex-col h-full bg-surface-muted border-l border-warm-100 animate-slide-in-right">
      {/* ── Header ── */}
      <div className="flex items-center justify-between px-5 py-4 border-b border-warm-100/80">
        <div className="flex items-center gap-2">
          <h2 className="text-base font-serif text-warm-900">
            Travel Assistant
          </h2>
          <span className="w-2 h-2 rounded-full bg-emerald-500" />
        </div>
        <button className="w-9 h-9 rounded-full bg-brand-500 text-white flex items-center justify-center hover:bg-brand-600 transition-colors">
          <Sparkles size={16} strokeWidth={2} />
        </button>
      </div>

      {/* ── Messages area ── */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto scrollbar-thin px-5 py-5 space-y-5">
        {messages.map((msg, i) => {
          const isAssistant = msg.role === "assistant";
          const isLast = i === messages.length - 1;
          // Show a typing indicator while the final assistant bubble is empty.
          const showTyping = isAssistant && isLast && isStreaming && msg.content === "";

          if (isAssistant) {
            return (
              <div key={i} className="flex gap-3">
                <div className="w-7 h-7 rounded-full bg-brand-100 flex items-center justify-center shrink-0 mt-0.5">
                  <Sparkles size={14} className="text-brand-500" />
                </div>
                <div className="space-y-3 flex-1 min-w-0">
                  <div className="chat-bubble whitespace-pre-wrap break-words">
                    {showTyping ? (
                      <span className="inline-flex gap-1 items-center text-warm-400">
                        <span className="w-1.5 h-1.5 rounded-full bg-warm-300 animate-bounce [animation-delay:-0.3s]" />
                        <span className="w-1.5 h-1.5 rounded-full bg-warm-300 animate-bounce [animation-delay:-0.15s]" />
                        <span className="w-1.5 h-1.5 rounded-full bg-warm-300 animate-bounce" />
                      </span>
                    ) : (
                      <p>{msg.content}</p>
                    )}
                  </div>
                </div>
              </div>
            );
          }

          return (
            <div key={i} className="flex justify-end">
              <div className="max-w-[85%] bg-brand-500 text-white rounded-2xl rounded-br-sm px-4 py-2.5 text-sm leading-relaxed whitespace-pre-wrap break-words shadow-sm">
                {msg.content}
              </div>
            </div>
          );
        })}
      </div>

      {/* ── Quick actions ── */}
      <div className="px-4 pt-3 border-t border-warm-100/80 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => sendMessage(SUGGEST_EXPERIENCES_PROMPT)}
          disabled={isStreaming}
          className="chat-action chat-action--secondary inline-flex items-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Sparkles size={13} strokeWidth={1.8} className="text-brand-500" />
          Suggest experiences
        </button>
      </div>

      {/* ── Input bar ── */}
      <div className="px-4 py-3">
        <div className="flex items-end gap-2 bg-surface rounded-xl border border-warm-200 px-3 py-2 focus-within:border-brand-300 transition-colors">
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Ask anything about your trip..."
            rows={1}
            className="flex-1 bg-transparent text-sm text-warm-800 placeholder:text-warm-400 resize-none focus:outline-none min-h-[24px] max-h-[96px] py-0.5"
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
          />
          <div className="flex items-center gap-1 shrink-0">
            <button className="p-1.5 text-warm-400 hover:text-warm-600 transition-colors">
              <Paperclip size={16} strokeWidth={1.8} />
            </button>
            <button className="p-1.5 text-warm-400 hover:text-warm-600 transition-colors">
              <Mic size={16} strokeWidth={1.8} />
            </button>
            <button
              onClick={handleSend}
              className={`p-1.5 rounded-lg transition-colors ${
                message.trim() && !isStreaming
                  ? "text-brand-500 hover:bg-brand-50"
                  : "text-warm-300 cursor-not-allowed"
              }`}
              disabled={!message.trim() || isStreaming}
            >
              <Send size={16} strokeWidth={1.8} />
            </button>
          </div>
        </div>
        <p className="text-2xs text-warm-400 text-center mt-1.5">
          Enter to send · Shift + Enter for a new line
        </p>
      </div>
    </aside>
  );
}
