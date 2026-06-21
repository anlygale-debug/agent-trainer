"use client";

import { useState, useEffect } from "react";
import { X, Save, RotateCcw } from "lucide-react";
import type { Agent } from "@/lib/agents";
import { AgentIcon } from "@/lib/agent-icon";

interface Props {
  agent: Agent;
  open: boolean;
  onClose: () => void;
  onSave: (id: string, prompt: string) => void;
}

export default function PromptEditor({ agent, open, onClose, onSave }: Props) {
  const [draft, setDraft] = useState(agent.systemPrompt);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setDraft(agent.systemPrompt);
  }, [agent]);

  const handleSave = () => {
    onSave(agent.id, draft);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const handleReset = () => {
    setDraft(agent.systemPrompt);
  };

  if (!open) return null;

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-40 bg-black/20 transition-opacity"
        onClick={onClose}
      />

      {/* Panel */}
      <div className="fixed right-0 top-0 z-50 flex h-full w-full max-w-[560px] flex-col border-l border-[var(--border)] bg-[var(--card)] animate-slide-in shadow-2xl">
        {/* Header */}
        <div className="flex h-14 items-center justify-between border-b border-[var(--border)] px-4">
          <div className="flex items-center gap-2">
            <AgentIcon name={agent.icon} size={18} strokeWidth={1.6} />
            <span className="text-[15px] font-medium text-[var(--foreground)]">
              {agent.name} — System Prompt
            </span>
          </div>
          <button
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--muted-foreground)] hover:bg-[var(--secondary)] hover:text-[var(--foreground)] transition-colors"
            aria-label="关闭"
          >
            <X size={16} />
          </button>
        </div>

        {/* Editor */}
        <div className="flex-1 min-h-0 p-4">
          <textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            className="h-full w-full resize-none rounded-xl border border-[var(--border)] bg-[var(--background)] p-4 text-[13.5px] leading-relaxed text-[var(--foreground)] outline-none focus:border-[var(--ring)] transition-colors font-mono"
            placeholder="输入 System Prompt..."
          />
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-[var(--border)] px-4 py-3">
          <button
            onClick={handleReset}
            className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[12.5px] text-[var(--muted-foreground)] hover:bg-[var(--secondary)] hover:text-[var(--foreground)] transition-colors"
          >
            <RotateCcw size={13} />
            重置
          </button>

          <button
            onClick={handleSave}
            className={`flex items-center gap-1.5 rounded-lg px-4 py-1.5 text-[12.5px] font-medium transition-all ${
              saved
                ? "bg-green-100 text-green-700"
                : "bg-[var(--primary)] text-[var(--primary-foreground)] hover:opacity-90"
            }`}
          >
            <Save size={13} />
            {saved ? "已保存" : "保存"}
          </button>
        </div>
      </div>
    </>
  );
}
