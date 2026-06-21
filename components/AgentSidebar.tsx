"use client";

import { PanelLeftClose, PanelLeftOpen, Plus, Bot } from "lucide-react";
import type { Agent } from "@/lib/agents";

interface Props {
  agents: Agent[];
  activeId: string;
  onSelect: (id: string) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  onAddAgent: () => void;
}

export default function AgentSidebar({
  agents,
  activeId,
  onSelect,
  collapsed,
  onToggleCollapse,
  onAddAgent,
}: Props) {
  if (collapsed) {
    return (
      <aside className="group/sb relative flex h-screen w-[60px] shrink-0 flex-col items-center bg-[var(--secondary)] py-3 transition-all duration-200">
        <button
          onClick={onToggleCollapse}
          className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--muted-foreground)]/60 hover:bg-[var(--background)]/60 hover:text-[var(--foreground)] transition-colors"
          aria-label="展开侧栏"
        >
          <PanelLeftOpen size={16} />
        </button>

        <nav className="mt-2 flex w-full flex-col items-center gap-0.5 px-1.5">
          {agents.map((agent) => (
            <button
              key={agent.id}
              onClick={() => onSelect(agent.id)}
              className={`relative flex h-9 w-9 items-center justify-center rounded-xl transition-all duration-150 hover:bg-[var(--background)]/60 ${
                activeId === agent.id
                  ? "text-[var(--primary)]"
                  : "text-[var(--foreground)]/70"
              }`}
              title={agent.name}
            >
              <Bot size={18} strokeWidth={1.6} />
              {activeId === agent.id && (
                <span className="absolute left-0 top-1/2 -translate-y-1/2 h-5 w-[3px] rounded-r-full bg-[var(--primary)]" />
              )}
            </button>
          ))}
        </nav>

        <div className="mt-auto pb-2">
          <button
            onClick={onAddAgent}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--muted-foreground)]/50 hover:bg-[var(--background)]/60 hover:text-[var(--foreground)] transition-colors"
            aria-label="新增智能体"
          >
            <Plus size={16} />
          </button>
        </div>
      </aside>
    );
  }

  return (
    <aside className="flex w-[220px] h-screen shrink-0 flex-col bg-[var(--secondary)] transition-all duration-200">
      <div className="flex h-14 items-center justify-between px-4">
        <span className="text-[14px] font-medium text-[var(--foreground)] tracking-[-0.01em]">
          智能体
        </span>
        <button
          onClick={onToggleCollapse}
          className="flex h-7 w-7 items-center justify-center rounded-md text-[var(--muted-foreground)]/60 hover:bg-[var(--background)]/60 hover:text-[var(--foreground)] transition-colors"
          aria-label="收起侧栏"
        >
          <PanelLeftClose size={15} />
        </button>
      </div>

      <nav className="px-2 pt-1 flex-1">
        {agents.map((agent) => (
          <button
            key={agent.id}
            onClick={() => onSelect(agent.id)}
            className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-[13.5px] transition-colors text-left ${
              activeId === agent.id
                ? "bg-[var(--background)]/80 text-[var(--foreground)] font-medium"
                : "text-[var(--foreground)]/85 hover:bg-[var(--background)]/60"
            }`}
          >
            <Bot size={16} strokeWidth={1.6} />
            <span className="truncate">{agent.name}</span>
          </button>
        ))}
      </nav>

      <div className="border-t border-[var(--border)]/40 px-3 py-2">
        <button
          onClick={onAddAgent}
          className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-[12.5px] text-[var(--muted-foreground)]/60 hover:bg-[var(--background)]/60 hover:text-[var(--foreground)] transition-colors"
        >
          <Plus size={14} />
          <span>新增智能体</span>
        </button>
      </div>
    </aside>
  );
}
