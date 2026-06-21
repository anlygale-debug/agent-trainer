import fs from "fs";
import path from "path";

function getAgentFresh(id: string) {
  const raw = fs.readFileSync(
    path.join(process.cwd(), "data", "agents.json"),
    "utf-8"
  );
  return JSON.parse(raw).find((a: { id: string }) => a.id === id);
}

export async function POST(req: Request) {
  const { agentId, messages } = await req.json();

  const agent = getAgentFresh(agentId);
  if (!agent) {
    return new Response(JSON.stringify({ error: "Agent not found" }), {
      status: 404,
      headers: { "Content-Type": "application/json" },
    });
  }

  const systemPrompt = agent.systemPrompt;

  // Build the messages array for Claude API
  const apiMessages = [
    ...(systemPrompt ? [{ role: "system" as const, content: systemPrompt }] : []),
    ...messages.map((m: { role: string; content: string }) => ({
      role: m.role as "user" | "assistant",
      content: m.content,
    })),
  ];

  // Use Anthropic API key from env, or pipe through claude CLI if no key
  const apiKey = process.env.ANTHROPIC_API_KEY;

  if (apiKey) {
    return streamFromAnthropicAPI(apiMessages);
  } else {
    return streamFromClaudeCLI(apiMessages);
  }
}

async function streamFromAnthropicAPI(messages: { role: string; content: string }[]) {
  const apiKey = process.env.ANTHROPIC_API_KEY!;
  const model = process.env.NEXT_PUBLIC_DEFAULT_MODEL || "claude-sonnet-4-6";

  const response = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
      "anthropic-beta": "messages-2023-12-15",
    },
    body: JSON.stringify({
      model,
      max_tokens: 4096,
      messages,
      stream: true,
    }),
  });

  if (!response.ok) {
    const error = await response.text();
    return new Response(error, { status: response.status });
  }

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const reader = response.body?.getReader();
      if (!reader) return;

      const decoder = new TextDecoder();
      let buffer = "";

      try {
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
            if (data === "[DONE]") {
              controller.enqueue(encoder.encode("data: [DONE]\n\n"));
              continue;
            }

            try {
              const parsed = JSON.parse(data);
              if (parsed.type === "content_block_delta" && parsed.delta?.text) {
                controller.enqueue(
                  encoder.encode(`data: ${JSON.stringify({ text: parsed.delta.text })}\n\n`)
                );
              }
            } catch {
              // skip malformed line
            }
          }
        }
      } finally {
        controller.enqueue(encoder.encode("data: [DONE]\n\n"));
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    },
  });
}

async function streamFromClaudeCLI(messages: { role: string; content: string }[]) {
  // Fallback: use `claude` CLI if available (Claude Code environment)
  const { spawn } = await import("child_process");
  const encoder = new TextEncoder();

  // Convert messages to a single prompt
  const prompt = messages
    .map((m) => (m.role === "system" ? `System: ${m.content}` : `${m.role}: ${m.content}`))
    .join("\n\n");

  const stream = new ReadableStream({
    async start(controller) {
      const proc = spawn("claude", ["-p", "--verbose", prompt], {
        env: { ...process.env, NO_COLOR: "1" },
        stdio: ["pipe", "pipe", "pipe"],
      });

      proc.stdout.on("data", (chunk: Buffer) => {
        const text = chunk.toString();
        if (text.trim()) {
          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify({ text })}\n\n`)
          );
        }
      });

      proc.on("close", () => {
        controller.enqueue(encoder.encode("data: [DONE]\n\n"));
        controller.close();
      });

      proc.on("error", () => {
        controller.enqueue(
          encoder.encode(
            `data: ${JSON.stringify({ error: "claude CLI not available. Set ANTHROPIC_API_KEY in .env.local" })}\n\n`
          )
        );
        controller.enqueue(encoder.encode("data: [DONE]\n\n"));
        controller.close();
      });
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    },
  });
}
