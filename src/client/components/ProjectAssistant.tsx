/**
 * ProjectAssistant — project-aware chat helper for TeamTracker.
 * Uses the current task, member, sprint, and team snapshot to answer common project questions.
 * If Gemini is configured, it calls the Gemini API; otherwise it falls back to local project summaries.
 */
import React, { useMemo, useState } from "react";
import { Box, Flex, Text, TextArea, Button } from "@radix-ui/themes";
import { Sparkle, ArrowUpRight } from "@phosphor-icons/react";
import type { Member, Sprint, Task, Team } from "../../shared/types";

interface ProjectAssistantProps {
  tasks: Task[];
  members: Member[];
  sprints: Sprint[];
  teams: Team[];
  currentUser?: { username?: string; role?: string };
  accessLevel?: string;
  activeSprintId?: number | null;
  activeTeamId?: number | null;
}

interface ChatMessage {
  id: number;
  sender: "assistant" | "user";
  text: string;
}

function formatDate(date?: string | null): string {
  if (!date) return "No date";
  const d = new Date(date);
  if (Number.isNaN(d.getTime())) return "No date";
  return d.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function getStatusLabel(status: string): string {
  const labels: Record<string, string> = {
    todo: "To Do",
    in_progress: "In Progress",
    done: "Done",
  };
  return labels[status] ?? status;
}

function normalizeAssistantText(text: string): string {
  return text
    .replace(/\*\*(.*?)\*\*/g, "$1")
    .replace(/__(.*?)__/g, "$1")
    .replace(/\*(.*?)\*/g, "$1")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/^\s*[-*]\s+/gm, "• ")
    .replace(/^\s*\d+\.\s+/gm, "")
    .replace(/^#{1,6}\s*/gm, "")
    .replace(/`/g, "")
    .replace(/\[(.*?)\]\([^)]*\)/g, "$1")
    .replace(/\s+\n/g, "\n")
    .trim();
}

export function ProjectAssistant({
  tasks,
  members,
  sprints,
  teams,
  currentUser,
  accessLevel,
  activeSprintId,
  activeTeamId,
}: ProjectAssistantProps): React.ReactElement {
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const access = (accessLevel ?? currentUser?.role ?? "viewer").toLowerCase();
  const canWrite = access === "admin" || access === "editor";
  const canManageTeams = access === "admin";
  const isReadOnly = !canWrite;
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 1,
      sender: "assistant",
      text: `Hi${currentUser?.username ? ` ${currentUser.username}` : ""}! I can help with your sprint health, ownership, workload, and task status. Try “How many tasks are open?” or “Who has the most work?”`,
    },
  ]);

  const summary = useMemo(() => {
    const total = tasks.length;
    const open = tasks.filter((t) => t.status !== "done").length;
    const done = tasks.filter((t) => t.status === "done").length;
    const overdue = tasks.filter((t) => {
      if (!t.due_date) return false;
      const due = new Date(t.due_date);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      return due < today && t.status !== "done";
    }).length;

    const byMember = members.map((member) => ({
      ...member,
      count: tasks.filter((task) => task.assignee_id === member.id).length,
    }));

    const activeSprint = activeSprintId
      ? sprints.find((s) => s.id === activeSprintId)
      : (sprints.find((s) => s.status === "active") ?? sprints[0]);
    const activeTeam = activeTeamId
      ? teams.find((t) => t.id === activeTeamId)
      : teams[0];

    return {
      total,
      open,
      done,
      overdue,
      activeSprint,
      activeTeam,
      byMember,
    };
  }, [tasks, members, sprints, teams, activeSprintId, activeTeamId]);

  const generateAnswer = (question: string): string => {
    const q = question.toLowerCase();

    if (q.includes("help") || q.includes("what can you do")) {
      const permissionNote =
        canWrite || canManageTeams
          ? "You can ask me to summarize work, check sprint health, and help with task or project updates."
          : "You can only ask me to read project data and summarize the current status.";
      return `${permissionNote} Try asking: “How many tasks are open?”, “Who has the most work?”, “What is due soon?”, or “Show project status.”`;
    }

    if (
      (q.includes("create") ||
        q.includes("add") ||
        q.includes("delete") ||
        q.includes("remove") ||
        q.includes("assign") ||
        q.includes("update") ||
        q.includes("move") ||
        q.includes("edit")) &&
      isReadOnly
    ) {
      return "Your current access level is read-only, so I can summarize project data but I cannot create, update, assign, or delete tasks, months, or teams on your behalf.";
    }

    if (q.includes("how many") && (q.includes("task") || q.includes("work"))) {
      const byStatus = ["todo", "in_progress", "done"].map((status) => {
        const count = tasks.filter((t) => t.status === status).length;
        return `${getStatusLabel(status)}: ${count}`;
      });
      return `Current project summary: ${summary.total} total tasks. ${byStatus.join("; ")}.`;
    }

    if (q.includes("open") || q.includes("pending")) {
      return `There are ${summary.open} open tasks right now. ${summary.overdue} tasks are overdue and need attention.`;
    }

    if (q.includes("overdue") || q.includes("due soon") || q.includes("due")) {
      const dueSoon = tasks
        .filter((task) => task.due_date && task.status !== "done")
        .slice()
        .sort(
          (a, b) =>
            new Date(a.due_date ?? "").getTime() -
            new Date(b.due_date ?? "").getTime(),
        )
        .slice(0, 3);

      if (dueSoon.length === 0) {
        return "No due dates are currently coming up for active tasks.";
      }

      return dueSoon
        .map((task) => `${task.title} (${formatDate(task.due_date)})`)
        .join("; ");
    }

    if (
      q.includes("who has") ||
      q.includes("most work") ||
      q.includes("workload") ||
      q.includes("member")
    ) {
      const topThree = [...summary.byMember]
        .sort((a, b) => b.count - a.count)
        .slice(0, 3);

      if (topThree.length === 0) {
        return "No members are assigned yet.";
      }

      return topThree
        .map((member) => `${member.name}: ${member.count} tasks`)
        .join("; ");
    }

    if (q.includes("project status") || q.includes("status")) {
      return `Project status: ${summary.total} tasks total, ${summary.open} open, ${summary.done} completed, and ${summary.overdue} overdue. ${summary.activeSprint ? `Current sprint: ${summary.activeSprint.name}.` : "No sprint selected."} ${summary.activeTeam ? `Current team: ${summary.activeTeam.name}.` : ""}`.trim();
    }

    if (q.includes("member") && (q.includes("list") || q.includes("names"))) {
      return members.map((member) => member.name).join(", ");
    }

    if (q.includes("sprint") || q.includes("month")) {
      return summary.activeSprint
        ? `Current sprint/month: ${summary.activeSprint.name}. Start: ${formatDate(summary.activeSprint.start_date)}. End: ${formatDate(summary.activeSprint.end_date)}.`
        : "No sprint data is currently selected.";
    }

    if (q.includes("team")) {
      return summary.activeTeam
        ? `Active team: ${summary.activeTeam.name}.` +
            (teams.length > 1 ? ` Total teams: ${teams.length}.` : "")
        : "No team is selected right now.";
    }

    return "I can summarize the project, workload, due dates, sprint status, and team activity. Ask about open tasks, overdue items, member workload, or sprint health.";
  };

  const handleSend = async (): Promise<void> => {
    const trimmed = input.trim();
    if (!trimmed || isLoading) return;

    const mutationIntent =
      /create|add|delete|remove|assign|update|move|edit/.test(
        trimmed.toLowerCase(),
      );

    if (mutationIntent && isReadOnly) {
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now(),
          sender: "user",
          text: trimmed,
        },
        {
          id: Date.now() + 1,
          sender: "assistant",
          text: "Your current access level is read-only, so I can summarize project data but I cannot create, update, assign, or delete tasks, months, or teams on your behalf.",
        },
      ]);
      setInput("");
      return;
    }

    const userMsg: ChatMessage = {
      id: Date.now(),
      sender: "user",
      text: trimmed,
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setIsLoading(true);

    const fallbackReply = generateAnswer(trimmed);

    try {
      const response = await fetch("/api/assistant/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          message: trimmed,
          context: {
            tasks,
            members,
            sprints,
            teams,
            activeSprintId,
            activeTeamId,
            currentUser,
            accessLevel: access,
            permissions: {
              canRead: true,
              canWrite,
              canManageTeams,
            },
          },
        }),
      });

      const data = await response.json().catch(() => ({}));
      const reply = normalizeAssistantText(
        typeof data.reply === "string" && data.reply.trim()
          ? data.reply
          : fallbackReply,
      );

      setMessages((prev) => [
        ...prev,
        {
          id: Date.now() + 1,
          sender: "assistant",
          text: reply,
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now() + 2,
          sender: "assistant",
          text: normalizeAssistantText(fallbackReply),
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  if (!isOpen) {
    return (
      <Box
        style={{
          position: "fixed",
          right: 20,
          bottom: 20,
          zIndex: 40,
        }}
      >
        <Button
          onClick={() => setIsOpen(true)}
          style={{
            width: 56,
            height: 56,
            borderRadius: 18,
            padding: 0,
            background:
              "linear-gradient(135deg, var(--blue-9), var(--violet-9))",
            boxShadow: "0 20px 36px rgba(59, 130, 246, 0.28)",
            border: "none",
          }}
          aria-label="Open project assistant"
        >
          <Sparkle size={22} weight="fill" />
        </Button>
      </Box>
    );
  }

  return (
    <Box
      className="tt-assistant-panel"
      style={{
        position: "fixed",
        right: 20,
        bottom: 20,
        width: 300,
        minWidth: 260,
        maxWidth: "calc(100vw - 28px)",
        maxHeight: "calc(100vh - 32px)",
        height: "min(460px, calc(100vh - 32px))",
        borderRadius: 18,
        border: "1px solid rgba(148,163,184,0.24)",
        background: "rgba(255,255,255,0.72)",
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
        boxShadow: "0 20px 38px rgba(15, 23, 42, 0.12)",
        zIndex: 40,
      }}
    >
      <Flex
        align="center"
        gap="2"
        px="3"
        py="3"
        style={{
          background:
            "linear-gradient(135deg, rgba(37,99,235,0.08), rgba(124,58,237,0.08))",
          borderBottom: "1px solid rgba(148,163,184,0.18)",
          flexShrink: 0,
        }}
      >
        <Box
          style={{
            width: 28,
            height: 28,
            borderRadius: 10,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            background:
              "linear-gradient(135deg, var(--blue-9), var(--violet-9))",
            color: "white",
          }}
        >
          <Sparkle size={14} />
        </Box>
        <Text size="3" weight="bold" style={{ flex: 1 }}>
          Project Copilot
        </Text>
        <Button
          size="1"
          variant="ghost"
          color="gray"
          onClick={() => setIsOpen(false)}
          aria-label="Close project assistant"
        >
          ✕
        </Button>
      </Flex>

      <Box
        style={{
          flex: 1,
          minHeight: 0,
          padding: 12,
          display: "flex",
          flexDirection: "column",
          gap: 10,
          overflowY: "auto",
          overscrollBehavior: "contain",
        }}
      >
        {messages.map((msg) => (
          <Flex
            key={msg.id}
            justify={msg.sender === "assistant" ? "flex-start" : "flex-end"}
          >
            <Box
              style={{
                maxWidth: "88%",
                background:
                  msg.sender === "assistant"
                    ? "rgba(241,245,249,0.9)"
                    : "linear-gradient(135deg, var(--blue-9), var(--violet-9))",
                color: msg.sender === "assistant" ? "var(--gray-12)" : "white",
                borderRadius: 14,
                padding: "10px 12px",
                border:
                  msg.sender === "assistant"
                    ? "1px solid rgba(148,163,184,0.18)"
                    : "none",
                boxShadow:
                  msg.sender === "assistant"
                    ? "0 6px 14px rgba(15, 23, 42, 0.04)"
                    : "0 10px 18px rgba(59,130,246,0.18)",
              }}
            >
              <Text
                size="2"
                style={{ whiteSpace: "pre-wrap", lineHeight: 1.5 }}
              >
                {msg.text}
              </Text>
            </Box>
          </Flex>
        ))}
        {isLoading && (
          <Text size="2" color="gray">
            Thinking…
          </Text>
        )}
      </Box>

      <Box p="3" pt="0">
        <TextArea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              void handleSend();
            }
          }}
          placeholder="Ask about tasks, members, or sprint health..."
          disabled={isLoading}
          style={{ minHeight: 80, resize: "vertical", borderRadius: 12 }}
        />
        <Flex justify="end" mt="2">
          <Button
            onClick={handleSend}
            size="2"
            disabled={isLoading}
            style={{ borderRadius: 10 }}
          >
            {isLoading ? "Thinking..." : "Ask"}
            <ArrowUpRight size={14} style={{ marginLeft: 6 }} />
          </Button>
        </Flex>
      </Box>
    </Box>
  );
}
