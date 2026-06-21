"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { ArrowUp, Square, Sun, Moon, RotateCcw } from "lucide-react";
import ChatMessage from "./ChatMessage";
import { AgentIcon } from "@/lib/agent-icon";
import type { Agent } from "@/lib/agents";

interface Message {
  role: "user" | "assistant";
  content: string;
}

interface Props {
  agent: Agent;
  messages: Message[];
  onMessagesChange: (updater: Message[] | ((prev: Message[]) => Message[])) => void;
  dark: boolean;
  onToggleDark: () => void;
  onOpenPromptEditor: () => void;
  onReset: () => void;
}

// Smooth character-by-character reveal for non-streaming responses
function useTypewriter(fullText: string, enabled: boolean) {
  const [displayed, setDisplayed] = useState("");
  const rafRef = useRef<number | null>(null);
  const idxRef = useRef(0);

  useEffect(() => {
    if (!enabled || !fullText) {
      setDisplayed(fullText);
      return;
    }

    idxRef.current = 0;
    setDisplayed("");

    // Skip the typing animation for very short texts
    if (fullText.length <= 20) {
      setDisplayed(fullText);
      return;
    }

    let startTime = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startTime;
      // Speed up over time: start slow, then accelerate
      const speed = Math.min(4, 1 + elapsed / 3000);
      const chars = Math.max(1, Math.floor(speed));
      idxRef.current = Math.min(fullText.length, idxRef.current + chars);
      setDisplayed(fullText.slice(0, idxRef.current));

      if (idxRef.current < fullText.length) {
        rafRef.current = requestAnimationFrame(tick);
      }
    };

    rafRef.current = requestAnimationFrame(tick);

    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [fullText, enabled]);

  return displayed;
}

export default function ChatArea({ agent, messages, onMessagesChange, dark, onToggleDark, onOpenPromptEditor, onReset }: Props) {
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [fullResponse, setFullResponse] = useState("");
  const [isThinkingDone, setIsThinkingDone] = useState(false);
  // Clear transient state when switching agents (no archiving — already in messages)
  useEffect(() => {
    setStreaming(false);
    setFullResponse("");
    setIsThinkingDone(false);
    abortRef.current?.abort();
  }, [agent.id]);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  // When messages is externally cleared (reset), flush transient state too
  useEffect(() => {
    if (messages.length === 0) {
      setStreaming(false);
      setFullResponse("");
      setIsThinkingDone(false);
      setInput("");
      abortRef.current?.abort();
    }
  }, [messages.length]);

  // Typewriter effect for non-streaming responses
  const displayedText = useTypewriter(fullResponse, !streaming && !!fullResponse);

  // Auto-resize textarea
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = Math.min(el.scrollHeight, 200) + "px";
  }, [input]);

  // Auto-scroll
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, fullResponse, displayedText]);

  const send = useCallback(async () => {
    const text = input.trim();
    if (!text || streaming) return;

    // Previous response already archived in messages — just add new user msg
    const userMsg: Message = { role: "user", content: text };
    const history = [...messages, userMsg];
    onMessagesChange([...messages, userMsg]);
    setInput("");
    setStreaming(true);
    setFullResponse("");
    setIsThinkingDone(false);

    abortRef.current = new AbortController();

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ agentId: agent.id, messages: history }),
        signal: abortRef.current.signal,
      });

      const reader = res.body?.getReader();
      if (!reader) throw new Error("No response body");

      const decoder = new TextDecoder();
      let buffer = "";
      let accumulated = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed || !trimmed.startsWith("data: ")) continue;
          const data = trimmed.slice(6);
          if (data === "[DONE]") continue;

          try {
            const parsed = JSON.parse(data);
            if (parsed.error) {
              accumulated += `\n\n*错误: ${parsed.error}*`;
            } else if (parsed.text) {
              accumulated += parsed.text;
            }
          } catch {
            // skip
          }
        }
      }

      // Mark thinking as done, trigger typewriter
      setIsThinkingDone(true);
      await new Promise((r) => setTimeout(r, 300));
      setStreaming(false);
      setFullResponse(accumulated);

      // Archive AFTER fullResponse is set — dedup hides it while typewriter runs
      if (accumulated) {
        onMessagesChange((prev) => {
          const lastMsg = prev[prev.length - 1];
          if (lastMsg?.role === "assistant" && lastMsg.content === accumulated) return prev;
          return [...prev, { role: "assistant" as const, content: accumulated }];
        });
      }
    } catch (err: unknown) {
      if (err instanceof Error && err.name === "AbortError") return;
      setStreaming(false);
      setIsThinkingDone(true);
      setFullResponse("*连接中断，请重试*");
    } finally {
      abortRef.current = null;
    }
  }, [input, streaming, messages, agent.id]);

  const stop = useCallback(() => {
    abortRef.current?.abort();
    setStreaming(false);
    if (fullResponse) {
      onMessagesChange((prev) => [...prev, { role: "assistant", content: fullResponse }]);
    }
    setFullResponse("");
    setIsThinkingDone(false);
  }, [fullResponse]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  };

  // Regenerate: remove last assistant reply and re-send last user message
  const handleRegenerate = useCallback(async () => {
    if (streaming || messages.length < 1) return;
    // Find last user message
    let lastUserIdx = -1;
    for (let i = messages.length - 1; i >= 0; i--) {
      if (messages[i].role === "user") { lastUserIdx = i; break; }
    }
    if (lastUserIdx === -1) return;
    const lastUserContent = messages[lastUserIdx].content;
    // Remove last assistant (if any) + re-trigger
    const trimmed = messages.slice(0, lastUserIdx);
    onMessagesChange(trimmed);

    // Trigger API call with same history
    setStreaming(true);
    setFullResponse("");
    setIsThinkingDone(false);
    abortRef.current = new AbortController();

    try {
      const history = [...trimmed, { role: "user" as const, content: lastUserContent }];
      onMessagesChange(history);

      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ agentId: agent.id, messages: history }),
        signal: abortRef.current.signal,
      });

      const reader = res.body?.getReader();
      if (!reader) throw new Error("No response body");
      const decoder = new TextDecoder();
      let buffer = "", accumulated = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";
        for (const line of lines) {
          const t = line.trim();
          if (!t || !t.startsWith("data: ")) continue;
          const d = t.slice(6);
          if (d === "[DONE]") continue;
          try {
            const p = JSON.parse(d);
            if (p.error) accumulated += `\n\n*错误: ${p.error}*`;
            else if (p.text) accumulated += p.text;
          } catch { /* skip */ }
        }
      }

      setIsThinkingDone(true);
      await new Promise((r) => setTimeout(r, 300));
      setStreaming(false);
      setFullResponse(accumulated);
      if (accumulated) {
        onMessagesChange((prev) => {
          const last = prev[prev.length - 1];
          if (last?.role === "assistant" && last.content === accumulated) return prev;
          return [...prev, { role: "assistant" as const, content: accumulated }];
        });
      }
    } catch (err: unknown) {
      if (err instanceof Error && err.name === "AbortError") return;
      setStreaming(false);
      setIsThinkingDone(true);
      setFullResponse("*连接中断，请重试*");
    } finally {
      abortRef.current = null;
    }
  }, [streaming, messages, agent.id, onMessagesChange]);

  // Delete the last turn (used by typewriter which isn't in messages)
  const handleDeleteLastTurn = useCallback(() => {
    if (messages.length === 0) return;
    // Find last user message index
    let lastUserIdx = -1;
    for (let i = messages.length - 1; i >= 0; i--) {
      if (messages[i].role === "user") { lastUserIdx = i; break; }
    }
    if (lastUserIdx === -1) return;
    const nextIsAsst = lastUserIdx + 1 < messages.length && messages[lastUserIdx + 1].role === "assistant";
    const newMessages = nextIsAsst
      ? [...messages.slice(0, lastUserIdx), ...messages.slice(lastUserIdx + 2)]
      : [...messages.slice(0, lastUserIdx), ...messages.slice(lastUserIdx + 1)];
    onMessagesChange(newMessages);
    // Also clear typewriter
    setFullResponse("");
  }, [messages, onMessagesChange]);

  // Delete turn: remove user message at index and following assistant
  const handleDelete = useCallback((userIdx: number) => {
    // Remove user message + next assistant message (if any)
    const nextIsAsst = userIdx + 1 < messages.length && messages[userIdx + 1].role === "assistant";
    const newMessages = nextIsAsst
      ? [...messages.slice(0, userIdx), ...messages.slice(userIdx + 2)]
      : [...messages.slice(0, userIdx), ...messages.slice(userIdx + 1)];
    onMessagesChange(newMessages);
  }, [messages, onMessagesChange]);

  const hasContent = messages.length > 0 || streaming || !!fullResponse;

  return (
    <div className="flex h-full flex-col overflow-hidden bg-[var(--background)]">
      {/* Header */}
      <div className="mx-auto flex w-full max-w-[960px] items-center justify-between px-6 pt-3 pb-0">
        <div className="flex items-center gap-2 min-w-0">
          <AgentIcon name={agent.icon} size={20} strokeWidth={1.6} />
          <h1 className="font-serif text-[17px] font-semibold text-[var(--foreground)] tracking-[-0.01em] truncate">
            {agent.name}
          </h1>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          {(messages.length > 0) && (
            <button
              onClick={onReset}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--muted-foreground)]/50 hover:bg-[var(--secondary)] hover:text-[var(--foreground)] transition-colors"
              aria-label="重置对话"
              title="重置对话"
            >
              <RotateCcw size={13} />
            </button>
          )}
          <button
            onClick={onToggleDark}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--muted-foreground)]/50 hover:bg-[var(--secondary)] hover:text-[var(--foreground)] transition-colors"
            aria-label="切换主题"
          >
            {dark ? <Sun size={14} /> : <Moon size={14} />}
          </button>
          <button
            onClick={onOpenPromptEditor}
            className="flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-[12px] text-[var(--muted-foreground)] hover:bg-[var(--secondary)] hover:text-[var(--foreground)] transition-colors"
          >
            Prompt
          </button>
        </div>
      </div>

      {/* Messages */}
      <div className="mx-auto flex w-full max-w-[960px] flex-1 min-h-0 flex-col overflow-hidden px-6">
        {!hasContent ? (
          <div className="flex flex-1 min-h-0 flex-col items-center justify-end pb-14 animate-fade-in">
            <div className="mb-5"><AgentIcon name={agent.icon} size={40} strokeWidth={1.4} /></div>
            <h2 className="text-[28px] font-medium text-[var(--foreground)] tracking-[-0.015em]">
              开始对话
            </h2>
            <p className="mt-2 text-[14px] text-[var(--muted-foreground)]">
              在这里训练 {agent.name}。每次对话都是对 Prompt 的校准。
            </p>
          </div>
        ) : (
          <div
            ref={scrollContainerRef}
            className="mx-auto w-full flex-1 min-h-0 space-y-9 overflow-y-auto pr-4 pt-6 [scrollbar-gutter:stable]"
            style={{
              WebkitMaskImage:
                "linear-gradient(to bottom, transparent 0px, black 24px, black calc(100% - 48px), transparent 100%)",
              paddingBottom: "48px",
            }}
          >
            {messages.map((msg, i) => {
              // Skip the last assistant msg if it matches current typewriter (avoids double display)
              const isLastAsst = msg.role === "assistant" && i === messages.length - 1;
              if (isLastAsst && fullResponse && msg.content === fullResponse) return null;
              const prevIsUser = i > 0 && messages[i - 1].role === "user";
              return (
                <ChatMessage
                  key={i}
                  role={msg.role}
                  content={msg.content}
                  isLastAssistant={isLastAsst}
                  onRegenerate={isLastAsst ? handleRegenerate : undefined}
                  onDelete={msg.role === "assistant" && prevIsUser ? () => handleDelete(i - 1) : undefined}
                />
              );
            })}
            {/* Thinking state: streaming but no response yet */}
            {streaming && !isThinkingDone && (
              <ChatMessage role="assistant" content="" isStreaming />
            )}
            {/* Typewriter: response received, progressively rendering */}
            {!streaming && displayedText && (
              <ChatMessage
                role="assistant"
                content={displayedText}
                isStreaming={false}
                isLastAssistant
                onRegenerate={handleRegenerate}
                onDelete={handleDeleteLastTurn}
              />
            )}
            <div ref={bottomRef} className="h-px w-full shrink-0" />
          </div>
        )}

        {/* Composer */}
        <div
          className="relative z-20 mx-auto w-full shrink-0 pb-5"
          style={{
            maxWidth: hasContent ? "960px" : "720px",
            transition: "max-width 650ms cubic-bezier(0.16, 1, 0.3, 1)",
          }}
        >
          {hasContent && (
            <div className="pointer-events-none absolute inset-x-0 top-0 h-6 bg-gradient-to-b from-transparent to-[var(--background)]/72" />
          )}
          <div className="relative">
            <div className="relative rounded-[26px] border border-[var(--border)]/55 bg-[var(--card)] shadow-[0_1px_2px_rgba(0,0,0,0.025),0_10px_28px_-10px_rgba(0,0,0,0.08)] transition-colors">
              <textarea
                ref={textareaRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                rows={1}
                placeholder="输入消息…（Shift+Enter 换行）"
                className="w-full resize-none overflow-hidden bg-transparent text-[16px] leading-relaxed text-[var(--foreground)] outline-none placeholder:text-[var(--muted-foreground)] py-3.5 pl-5 pr-14"
                style={{ transition: "height 0.15s ease-out" }}
              />

              <div className="flex items-center justify-end px-3 pb-2 pt-0.5">
                {streaming ? (
                  <button
                    type="button"
                    onClick={stop}
                    className="group relative inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-[var(--primary)] text-[var(--primary-foreground)] transition-[background-color,transform] duration-150 hover:bg-[var(--primary)]/90 active:scale-95"
                    aria-label="停止生成"
                  >
                    <span className="pointer-events-none absolute inset-[3px] rounded-full border-[1.5px] border-white/25 border-t-white/85 animate-spin opacity-90 transition-opacity group-hover:opacity-40" />
                    <Square size={10} strokeWidth={2.6} className="relative z-10 fill-current" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={send}
                    disabled={!input.trim()}
                    className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-[var(--primary)] text-[var(--primary-foreground)] transition-[background-color,transform,opacity] duration-150 hover:bg-[var(--primary)]/90 active:scale-95 disabled:opacity-25"
                    aria-label="发送"
                  >
                    <ArrowUp size={16} strokeWidth={2.5} />
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {!hasContent && (
          <div
            aria-hidden="true"
            className="shrink-0"
            style={{
              flexGrow: 1.4,
              transition: "flex-grow 650ms cubic-bezier(0.16, 1, 0.3, 1)",
            }}
          />
        )}
      </div>
    </div>
  );
}
