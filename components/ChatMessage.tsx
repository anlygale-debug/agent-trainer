"use client";

import { useState } from "react";
import ReactMarkdown from "react-markdown";
import { Check, Copy, RefreshCcw, Trash2 } from "lucide-react";

interface Props {
  role: "user" | "assistant";
  content: string;
  isStreaming?: boolean;
  isFadingOut?: boolean;
  isLastAssistant?: boolean;
  onRegenerate?: () => void;
  onDelete?: () => void;
}

export default function ChatMessage({ role, content, isStreaming, isFadingOut, isLastAssistant, onRegenerate, onDelete }: Props) {
  if (role === "user") {
    return (
      <div className="group flex justify-end animate-fade-in">
        <div className="flex max-w-[75%] flex-col items-end gap-1">
          <div className="rounded-2xl bg-[var(--secondary)] px-4 py-2.5 text-[14px] leading-relaxed text-[var(--foreground)] shadow-sm">
            <div className="whitespace-pre-wrap">{content}</div>
          </div>
          <CopyButton text={content} />
        </div>
      </div>
    );
  }

  const hasContent = content.trim().length > 0;

  return (
    <div className="w-full animate-fade-in">
      {/* Streaming status header — DeepTutor-style ReasoningMark */}
      {(isStreaming || isFadingOut) && (
        <div
          className={`mb-3 flex items-center gap-2.5 text-[14px] font-semibold leading-none transition-opacity duration-300 ${
            isFadingOut ? "opacity-0" : "opacity-100"
          }`}
        >
          <svg
            viewBox="0 0 24 24"
            width={22}
            height={22}
            fill="none"
            stroke="currentColor"
            strokeWidth={1.5}
            strokeLinecap="round"
            strokeLinejoin="round"
            className="shrink-0 text-[var(--primary)]/90 dt-breathing-text dt-mark-pulse"
            aria-hidden="true"
          >
            <g transform="rotate(12 12 12)">
              <path d="M12 2 L12 7.5" />
              <path d="M12 22 L12 16.5" />
              <path d="M2 12 L7.5 12" />
              <path d="M22 12 L16.5 12" />
              <path d="M4.6 4.6 L8.4 8.4" />
              <path d="M19.4 19.4 L15.6 15.6" />
              <path d="M4.2 19.8 L8.2 15.8" />
              <path d="M19.8 4.2 L15.8 8.2" />
              <path d="M7.6 2.3 L9 5.8" />
              <path d="M16.4 2.3 L15 5.8" />
              <path d="M7.6 21.7 L9 18.2" />
              <path d="M16.4 21.7 L15 18.2" />
            </g>
          </svg>
          <span className="dt-breathing-text">Thinking…</span>
        </div>
      )}

      {/* Model thinking card — when content has <think> blocks */}
      <ThinkingBlock content={content} />

      {/* Main response body */}
      {hasContent && (
        <div className="md-renderer prose max-w-none font-serif text-[16px] leading-[1.75] text-[var(--foreground)]">
          <ReactMarkdown
            components={{
              h1: ({ children }) => (
                <h1 className="scroll-mt-20 font-sans text-2xl font-bold tracking-tight mt-8 mb-4 text-[var(--foreground)]">
                  {children}
                </h1>
              ),
              h2: ({ children }) => (
                <h2 className="scroll-mt-20 font-sans text-xl font-semibold tracking-tight mt-7 mb-3 text-[var(--foreground)]">
                  {children}
                </h2>
              ),
              h3: ({ children }) => (
                <h3 className="scroll-mt-20 font-sans text-lg font-semibold tracking-tight mt-6 mb-2.5 text-[var(--foreground)]">
                  {children}
                </h3>
              ),
              h4: ({ children }) => (
                <h4 className="scroll-mt-20 font-sans text-base font-semibold mt-5 mb-2 text-[var(--foreground)]">
                  {children}
                </h4>
              ),
              p: ({ children }) => (
                <p className="mb-3 last:mb-0">{children}</p>
              ),
              ul: ({ children }) => (
                <ul className="my-4 ml-4 list-disc text-[var(--foreground)]">{children}</ul>
              ),
              ol: ({ children }) => (
                <ol className="my-4 ml-4 list-decimal text-[var(--foreground)]">{children}</ol>
              ),
              li: ({ children }) => (
                <li className="my-0.5 pl-0">{children}</li>
              ),
              blockquote: ({ children }) => (
                <blockquote className="border-l-[3px] border-[var(--muted-foreground)] pl-4 italic text-[var(--muted-foreground)] [&>p]:mb-1 my-4">
                  {children}
                </blockquote>
              ),
              code: ({ className, children }) => {
                const isInline = !className;
                if (isInline) {
                  return (
                    <code className="rounded bg-[var(--muted)] px-1.5 py-0.5 font-mono text-[0.875em] text-[var(--foreground)]">
                      {children}
                    </code>
                  );
                }
                return (
                  <div className="overflow-hidden rounded-xl border border-[var(--border)] bg-[#1f2937] my-4">
                    <pre className="overflow-x-auto p-4 text-sm leading-[1.7] text-[#e5e7eb]">
                      <code className={className}>{children}</code>
                    </pre>
                  </div>
                );
              },
              a: ({ href, children }) => (
                <a
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[var(--primary)] underline decoration-[var(--primary)]/40 underline-offset-2 transition-colors hover:decoration-[var(--primary)]"
                >
                  {children}
                </a>
              ),
              hr: () => <hr className="h-px border-none bg-[var(--border)] my-4" />,
              table: ({ children }) => (
                <div className="overflow-x-auto rounded-lg border border-[var(--border)] shadow-sm my-4">
                  <table className="min-w-full divide-y divide-[var(--border)] text-sm">
                    {children}
                  </table>
                </div>
              ),
              th: ({ children }) => (
                <th className="border-b border-[var(--border)] bg-[var(--muted)] px-3 py-2 text-left font-semibold text-[var(--foreground)]">
                  {children}
                </th>
              ),
              td: ({ children }) => (
                <td className="border-b border-[var(--border)] px-3 py-2 text-[var(--muted-foreground)]">
                  {children}
                </td>
              ),
            }}
          >
            {content}
          </ReactMarkdown>
        </div>
      )}

      {/* Action row — visible for completed assistant messages */}
      {!isStreaming && hasContent && (
        <AssistantActions
          content={content}
          isLast={!!isLastAssistant}
          onRegenerate={isLastAssistant ? onRegenerate : undefined}
          onDelete={onDelete}
        />
      )}
    </div>
  );
}

function AssistantActions({
  content,
  isLast,
  onRegenerate,
  onDelete,
}: {
  content: string;
  isLast: boolean;
  onRegenerate?: () => void;
  onDelete?: () => void;
}) {
  const [deleteConfirm, setDeleteConfirm] = useState(false);

  return (
    <div className="mt-3 flex items-center gap-1">
      <ActionCopyButton text={content} />
      {isLast && onRegenerate && (
        <button
          onClick={onRegenerate}
          className="inline-flex items-center justify-center rounded-md p-1 text-[var(--muted-foreground)] transition-colors hover:bg-[var(--muted)]/50 hover:text-[var(--foreground)]"
          aria-label="重新生成"
        >
          <RefreshCcw size={15} strokeWidth={1.5} />
        </button>
      )}
      {onDelete && (
        deleteConfirm ? (
          <div className="inline-flex items-center gap-1.5 text-[11px]">
            <span className="text-[var(--muted-foreground)]">删除此轮对话？</span>
            <button
              onClick={() => { onDelete(); setDeleteConfirm(false); }}
              className="rounded-md px-1.5 py-0.5 font-medium text-[var(--destructive)] hover:bg-[var(--destructive)]/10"
            >
              删除
            </button>
            <button
              onClick={() => setDeleteConfirm(false)}
              className="rounded-md px-1.5 py-0.5 font-medium text-[var(--muted-foreground)] hover:bg-[var(--muted)]/40"
            >
              取消
            </button>
          </div>
        ) : (
          <button
            onClick={() => setDeleteConfirm(true)}
            className="inline-flex items-center justify-center rounded-md p-1 text-[var(--muted-foreground)] transition-colors hover:bg-[var(--muted)]/50 hover:text-[var(--foreground)]"
            aria-label="删除"
          >
            <Trash2 size={15} strokeWidth={1.5} />
          </button>
        )
      )}
    </div>
  );
}

function ActionCopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  if (copied) {
    return (
      <span className="inline-flex items-center justify-center rounded-md p-1 text-[var(--primary)]">
        <Check size={15} strokeWidth={1.5} />
      </span>
    );
  }

  return (
    <button
      onClick={handleCopy}
      className="inline-flex items-center justify-center rounded-md p-1 text-[var(--muted-foreground)] transition-colors hover:bg-[var(--muted)]/50 hover:text-[var(--foreground)]"
      aria-label="复制"
    >
      <Copy size={15} strokeWidth={1.5} />
    </button>
  );
}

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  return (
    <div className="flex h-7 items-center justify-end gap-1 opacity-0 transition-opacity group-hover:opacity-100">
      <button
        onClick={handleCopy}
        className="inline-flex items-center justify-center rounded-md p-1 transition-colors text-[var(--muted-foreground)] hover:bg-[var(--muted)]/50 hover:text-[var(--foreground)]"
        aria-label="复制"
      >
        {copied ? <Check size={15} strokeWidth={1.5} className="text-[var(--primary)]" /> : <Copy size={15} strokeWidth={1.5} />}
      </button>
    </div>
  );
}

function ThinkingBlock({ content }: { content: string }) {
  const [open, setOpen] = useState(true);

  // Extract <think>...</think> sections
  const thinkMatch = content.match(/<think>([\s\S]*?)<\/think>/);
  if (!thinkMatch) return null;
  const thinkContent = thinkMatch[1].trim();
  if (!thinkContent) return null;

  return (
    <details
      open={open}
      onToggle={(e) => setOpen((e.target as HTMLDetailsElement).open)}
      className="group/think my-3 overflow-hidden rounded-xl border border-[var(--border)]/60 bg-[var(--card)]/40 transition-colors hover:border-[var(--border)]"
    >
      <summary className="flex cursor-pointer list-none items-center gap-2 px-3 py-2 text-[12px] font-medium text-[var(--muted-foreground)] transition-colors hover:text-[var(--foreground)] [&::-webkit-details-marker]:hidden">
        <svg
          className="shrink-0 opacity-70 transition-transform group-open/think:rotate-180"
          width="12"
          height="12"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
        <span className="tracking-wide">模型思考</span>
      </summary>
      <div className="border-t border-[var(--border)]/40 bg-[var(--background)]/40 px-3 py-2">
        <div className="max-w-none font-sans text-[11px] leading-[1.55] text-[var(--muted-foreground)] italic">
          {thinkContent}
        </div>
      </div>
    </details>
  );
}
