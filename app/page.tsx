"use client";

import { useState, useEffect, useCallback } from "react";
import AgentSidebar from "@/components/AgentSidebar";
import ChatArea from "@/components/ChatArea";
import PromptEditor from "@/components/PromptEditor";
import AddAgentModal from "@/components/AddAgentModal";

interface Agent {
  id: string;
  name: string;
  icon: string;
  systemPrompt: string;
}

interface Message {
  role: "user" | "assistant";
  content: string;
}

export default function Home() {
  const [agents, setAgents] = useState<Agent[]>([]);
  const [activeId, setActiveId] = useState("");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [promptEditorOpen, setPromptEditorOpen] = useState(false);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [dark, setDark] = useState(false);
  const [loading, setLoading] = useState(true);
  // Persist messages per agent — restore from localStorage on mount
  const [messagesMap, setMessagesMap] = useState<Record<string, Message[]>>(() => {
    if (typeof window === "undefined") return {};
    try {
      const saved = localStorage.getItem("agent-trainer-messages");
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  // Sync to localStorage whenever messages change
  useEffect(() => {
    localStorage.setItem("agent-trainer-messages", JSON.stringify(messagesMap));
  }, [messagesMap]);

  // Load theme
  useEffect(() => {
    setDark(document.documentElement.classList.contains("dark"));
  }, []);

  // Load agents
  useEffect(() => {
    fetch("/api/agents")
      .then((r) => r.json())
      .then((data: Agent[]) => {
        setAgents(data);
        if (data.length > 0) setActiveId(data[0].id);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const activeAgent = agents.find((a) => a.id === activeId);
  const activeMessages = messagesMap[activeId] || [];

  const handleResetMessages = useCallback(() => {
    setMessagesMap((prev) => ({ ...prev, [activeId]: [] }));
  }, [activeId]);

  const setActiveMessages = useCallback(
    (updater: Message[] | ((prev: Message[]) => Message[])) => {
      setMessagesMap((prev) => ({
        ...prev,
        [activeId]: typeof updater === "function" ? updater(prev[activeId] || []) : updater,
      }));
    },
    [activeId]
  );

  const toggleDark = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    localStorage.setItem("agent-trainer-theme", next ? "dark" : "light");
  };

  const handleSelectAgent = (id: string) => {
    setActiveId(id);
  };

  const handleCreateAgent = useCallback(async (name: string) => {
    const id = name.toLowerCase().replace(/\s+/g, "-");
    const newAgent = {
      id,
      name,
      icon: "Sparkles",
      systemPrompt: "你是一位智能助手。",
    };
    const res = await fetch("/api/agents", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newAgent),
    });
    const data: Agent = await res.json();
    setAgents((prev) => [...prev, data]);
    setActiveId(data.id);
  }, []);

  const handleSavePrompt = useCallback(async (id: string, systemPrompt: string) => {
    const res = await fetch(`/api/agents/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ systemPrompt }),
    });
    const updated = await res.json();
    setAgents((prev) =>
      prev.map((a) => (a.id === id ? { ...a, systemPrompt: updated.systemPrompt } : a))
    );
  }, []);

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-[var(--background)]">
        <span className="text-[var(--muted-foreground)] text-sm">加载中...</span>
      </div>
    );
  }

  if (!activeAgent) {
    return (
      <div className="flex h-screen items-center justify-center bg-[var(--background)]">
        <span className="text-[var(--muted-foreground)]">没有找到智能体。请检查 data/agents.json</span>
      </div>
    );
  }

  return (
    <div className="flex h-screen overflow-hidden">
      <AgentSidebar
        agents={agents}
        activeId={activeId}
        onSelect={handleSelectAgent}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed(!sidebarCollapsed)}
        onAddAgent={() => setAddModalOpen(true)}
      />

      <main className="flex-1 overflow-hidden">
        <ChatArea
          agent={activeAgent}
          messages={activeMessages}
          onMessagesChange={setActiveMessages}
          dark={dark}
          onToggleDark={toggleDark}
          onOpenPromptEditor={() => setPromptEditorOpen(true)}
          onReset={handleResetMessages}
        />
      </main>

      <PromptEditor
        agent={activeAgent}
        open={promptEditorOpen}
        onClose={() => setPromptEditorOpen(false)}
        onSave={handleSavePrompt}
      />

      <AddAgentModal
        open={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        onCreate={handleCreateAgent}
      />
    </div>
  );
}
