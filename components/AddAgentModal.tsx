"use client";

import { useState } from "react";
import { X } from "lucide-react";

interface Props {
  open: boolean;
  onClose: () => void;
  onCreate: (name: string) => void;
}

export default function AddAgentModal({ open, onClose, onCreate }: Props) {
  const [name, setName] = useState("");

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    onCreate(trimmed);
    setName("");
    onClose();
  };

  return (
    <>
      <div
        className="fixed inset-0 z-50 bg-black/20 transition-opacity"
        onClick={onClose}
      />
      <div className="fixed inset-0 z-50 flex items-center justify-center">
        <div className="w-full max-w-[400px] rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 shadow-2xl animate-pop-in">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-[17px] font-medium text-[var(--foreground)] tracking-[-0.01em]">
              新增智能体
            </h2>
            <button
              onClick={onClose}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--muted-foreground)] hover:bg-[var(--secondary)] hover:text-[var(--foreground)] transition-colors"
            >
              <X size={16} />
            </button>
          </div>

          <form onSubmit={handleSubmit}>
            <label className="block text-[13px] text-[var(--muted-foreground)] mb-1.5">
              智能体名称
            </label>
            <input
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="例如：我的咨询师"
              className="w-full rounded-xl border border-[var(--input)] bg-[var(--background)] px-4 py-2.5 text-[14px] text-[var(--foreground)] outline-none placeholder:text-[var(--muted-foreground)]/60 focus:border-[var(--ring)] transition-colors"
            />
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg px-4 py-2 text-[13px] text-[var(--muted-foreground)] hover:bg-[var(--secondary)] transition-colors"
              >
                取消
              </button>
              <button
                type="submit"
                disabled={!name.trim()}
                className={`rounded-lg px-5 py-2 text-[13px] font-medium transition-all ${
                  name.trim()
                    ? "bg-[var(--primary)] text-[var(--primary-foreground)] hover:opacity-90"
                    : "bg-[var(--muted)] text-[var(--muted-foreground)] cursor-not-allowed"
                }`}
              >
                创建
              </button>
            </div>
          </form>
        </div>
      </div>
    </>
  );
}
