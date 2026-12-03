"use client";

import * as React from "react";

export interface MiraApprovalPayload {
  action?: string;
  tool_name: string;
  arguments: Record<string, unknown>;
  reason?: string;
}

export interface MiraAgentMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  thoughts?: string[];
}

interface SSEPayload {
  type: "thought" | "token" | "error" | "done" | "approval_required";
  content?: string;
  payload?: MiraApprovalPayload;
  session_id?: string;
}

export function useMiraAgentStream(sessionId: string, projectId = "default_project") {
  const [messages, setMessages] = React.useState<MiraAgentMessage[]>([]);
  const [thoughts, setThoughts] = React.useState<string[]>([]);
  const [isStreaming, setIsStreaming] = React.useState(false);
  const [pendingApproval, setPendingApproval] = React.useState<MiraApprovalPayload | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  const consumeSSEStream = React.useCallback(async (response: Response, assistantMsgId: string) => {
    if (!response.body) {
      throw new Error("No response body received from agent stream.");
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const parts = buffer.split("\n\n");
      buffer = parts.pop() ?? "";

      for (const part of parts) {
        const line = part
          .split("\n")
          .find((l) => l.startsWith("data: "));
        if (!line) continue;

        let event: SSEPayload;
        try {
          event = JSON.parse(line.slice(6)) as SSEPayload;
        } catch {
          continue;
        }

        if (event.type === "thought" && event.content) {
          setThoughts((prev) => [...prev, event.content!]);
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantMsgId
                ? { ...m, thoughts: [...(m.thoughts ?? []), event.content!] }
                : m
            )
          );
        } else if (event.type === "token" && event.content) {
          let textChunk = event.content;
          // Handle LangChain/Gemini list-of-blocks stringified output if present
          if (textChunk.startsWith("[{") && textChunk.includes("'text':")) {
            try {
              const normalized = textChunk.replace(/'/g, '"');
              const parsed = JSON.parse(normalized);
              if (Array.isArray(parsed) && parsed[0]?.text) {
                textChunk = parsed[0].text;
              }
            } catch {
              // Keep raw textChunk if not JSON-parseable
            }
          }
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantMsgId ? { ...m, content: m.content + textChunk } : m
            )
          );
        } else if (event.type === "approval_required" && event.payload) {
          setPendingApproval(event.payload);
        } else if (event.type === "error") {
          setError(event.content ?? "Agent stream error");
        }
      }
    }
  }, []);

  const sendMessage = React.useCallback(
    async (prompt: string) => {
      if (!prompt.trim() || isStreaming) return;
      setError(null);
      setPendingApproval(null);
      setThoughts([]);
      setIsStreaming(true);

      const userMsgId = `user_${Date.now()}`;
      const assistantMsgId = `assistant_${Date.now() + 1}`;
      setMessages((prev) => [
        ...prev,
        { id: userMsgId, role: "user", content: prompt },
        { id: assistantMsgId, role: "assistant", content: "", thoughts: [] },
      ]);

      try {
        const res = await fetch("/api/agent/run", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            session_id: sessionId,
            project_id: projectId,
            prompt,
          }),
        });
        if (!res.ok) {
          const errText = await res.text();
          throw new Error(errText || `HTTP ${res.status}`);
        }
        await consumeSSEStream(res, assistantMsgId);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to run agent");
      } finally {
        setIsStreaming(false);
      }
    },
    [consumeSSEStream, isStreaming, projectId, sessionId]
  );

  const resolveApproval = React.useCallback(
    async (approved: boolean, reason = "") => {
      if (!pendingApproval || isStreaming) return;
      setPendingApproval(null);
      setError(null);
      setIsStreaming(true);

      const assistantMsgId = `assistant_resume_${Date.now()}`;
      setMessages((prev) => [
        ...prev,
        { id: assistantMsgId, role: "assistant", content: "", thoughts: [] },
      ]);

      try {
        const res = await fetch("/api/agent/resume", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            session_id: sessionId,
            approved,
            reason,
          }),
        });
        if (!res.ok) {
          const errText = await res.text();
          throw new Error(errText || `HTTP ${res.status}`);
        }
        await consumeSSEStream(res, assistantMsgId);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to resume agent");
      } finally {
        setIsStreaming(false);
      }
    },
    [consumeSSEStream, isStreaming, pendingApproval, sessionId]
  );

  return {
    messages,
    thoughts,
    isStreaming,
    pendingApproval,
    error,
    sendMessage,
    resolveApproval,
  };
}
