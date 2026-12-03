"use client"

import * as React from "react"
import { useChat } from "@ai-sdk/react"
import {
  DefaultChatTransport,
  isToolUIPart,
  lastAssistantMessageIsCompleteWithApprovalResponses,
  type UIMessage,
} from "ai"

import {
  Conversation,
  ConversationContent,
  ConversationEmptyState,
  ConversationScrollButton,
} from "@/components/ai-elements/conversation"
import {
  Message,
  MessageContent,
  MessageResponse,
} from "@/components/ai-elements/message"
import {
  PromptInput,
  PromptInputBody,
  PromptInputTextarea,
  PromptInputFooter,
  PromptInputTools,
  PromptInputSelect,
  PromptInputSelectTrigger,
  PromptInputSelectContent,
  PromptInputSelectItem,
  usePromptInputAttachments,
} from "@/components/ai-elements/prompt-input"
import { GroupChatAvatar } from "@/components/group-chat-avatar"
import {
  Tool,
  ToolHeader,
  ToolContent,
  ToolInput,
  ToolOutput,
} from "@/components/ai-elements/tool"
import {
  Terminal,
  TerminalHeader,
  TerminalTitle,
  TerminalActions,
  TerminalCopyButton,
  TerminalContent,
} from "@/components/ai-elements/terminal"
import {
  Reasoning,
  ReasoningTrigger,
  ReasoningContent,
} from "@/components/ai-elements/reasoning"
import { VoiceDictation } from "@/components/voice-dictation"
import {
  Terminal as TerminalIcon,
  FileText,
  FileCode2,
  FolderCode,
  MousePointerClick,
  MousePointer,
  ArrowUpDown,
  ArrowRightLeft,
  Keyboard,
  MonitorDot,
  Monitor,
  Download,
  BrainCircuit,
  Database,
  Paperclip,
  Paperclip as PaperclipIcon,
  File,
  X,
  Globe,
  Search,
  Plus,
  Image as ImageIcon,
  Sparkles,
  FileUp,
  Command,
  ExternalLink,
  Cpu,
  AlertCircle,
  RotateCcw,
  ArrowUp,
  ChevronDown,
  Square,
  CheckCircle2,
  ShieldAlert,
  Check,
  Copy,
  FileCheck2,
  PlayCircle,
  Wrench,
} from "lucide-react"
import { ChatAvatar } from "@/components/chat-avatar"
import { useMiraAgentStream } from "@/hooks/useMiraAgentStream"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"

export interface ChatProps {
  chatId: string
  bot?: {
    id?: string | null
    name?: string | null
    avatar?: string | null
    job?: string | null
    instructions?: string | null
    sandboxId?: string | null
  } | null
  chat?: {
    id: string
    kind: "direct" | "group"
    name?: string | null
  } | null
  bots?: Array<{
    id: string
    name: string
    avatar?: string | null
    job: string
    instructions?: string | null
    sandboxId?: string | null
  }>
  initialMessages?: UIMessage[]
}

export function ChatInterface({
  chatId,
  bot,
  chat,
  bots = [],
  initialMessages = [],
}: ChatProps) {
  const memberBots = React.useMemo(() => {
    if (bots && bots.length > 0) return bots
    if (bot) return [bot as any]
    return []
  }, [bots, bot])

  const isGroup = chat?.kind === "group" || memberBots.length > 1

  const [selectedBotId, setSelectedBotId] = React.useState<string>(() => {
    return memberBots[0]?.id ?? bot?.id ?? ""
  })

  const selectedBot = React.useMemo(() => {
    return memberBots.find((b) => b.id === selectedBotId) ?? memberBots[0] ?? bot
  }, [memberBots, selectedBotId, bot])

  const clientData = React.useMemo(
    () => ({
      botId: selectedBot?.id ?? "",
      botName: selectedBot?.name ?? "AI Teammate",
      botJob: selectedBot?.job ?? "AI Assistant",
      botInstructions: selectedBot?.instructions ?? "",
      sandboxId: selectedBot?.sandboxId ?? "",
      isGroup,
      chatName: chat?.name ?? (isGroup ? "Group Chat" : undefined),
      groupMembers: memberBots.map((b) => ({
        id: b.id,
        name: b.name,
        job: b.job,
        instructions: b.instructions ?? undefined,
      })),
    }),
    [selectedBot, isGroup, chat, memberBots]
  )

  const transport = React.useMemo(() => {
    return new DefaultChatTransport({
      api: "/api/chat",
      body: {
        chatId,
        clientData,
      },
    })
  }, [chatId, clientData])

  return (
    <ChatView
      chatId={chatId}
      bot={selectedBot}
      chat={chat}
      bots={memberBots}
      isGroup={isGroup}
      selectedBotId={selectedBotId}
      onSelectBot={setSelectedBotId}
      transport={transport}
      initialMessages={initialMessages}
    />
  )
}

function AttachmentChip({
  name,
  contentType,
  url,
  onRemove,
}: {
  id?: string
  name: string
  contentType?: string
  url?: string
  onRemove: () => void
}) {
  const isPdf =
    contentType === "application/pdf" || name.toLowerCase().endsWith(".pdf")
  const isImage = contentType?.startsWith("image/")
  const isCode = /\.(ts|js|py|json|csv|md|txt|sh)$/i.test(name)

  return (
    <div className="flex items-center gap-2 rounded-xl border border-border/80 bg-background/90 hover:bg-background px-2.5 py-1 text-xs text-foreground shadow-2xs group shrink-0 transition-all hover:border-cyan-500/50">
      <div className="shrink-0">
        {isImage && url ? (
          <img
            src={url}
            alt={name}
            className="size-5 rounded-md object-cover border border-border/60"
          />
        ) : isPdf ? (
          <div className="flex size-5 items-center justify-center rounded-md bg-rose-500/15 text-rose-500 border border-rose-500/25">
            <FileText className="size-3" strokeWidth={1.75} />
          </div>
        ) : isCode ? (
          <div className="flex size-5 items-center justify-center rounded-md bg-emerald-500/15 text-emerald-500 border border-emerald-500/25">
            <FileCode2 className="size-3" strokeWidth={1.75} />
          </div>
        ) : (
          <div className="flex size-5 items-center justify-center rounded-md bg-cyan-500/15 text-cyan-500 border border-cyan-500/25">
            <File className="size-3" strokeWidth={1.75} />
          </div>
        )}
      </div>
      <div className="flex flex-col min-w-0">
        <span className="max-w-[130px] sm:max-w-[180px] truncate text-xs font-semibold text-foreground">
          {name}
        </span>
        <span className="text-[9px] text-muted-foreground uppercase font-mono tracking-wider">
          {isPdf ? "PDF" : isImage ? "Image" : isCode ? "Code" : "File"}
        </span>
      </div>
      <button
        type="button"
        onClick={onRemove}
        className="ml-0.5 size-4 rounded-full hover:bg-muted text-muted-foreground hover:text-foreground flex items-center justify-center transition-colors cursor-pointer"
        title={`Remove ${name}`}
        aria-label={`Remove ${name}`}
      >
        <X className="size-2.5" strokeWidth={2} />
      </button>
    </div>
  )
}

function PromptAttachmentsPreview() {
  const attachments = usePromptInputAttachments()
  if (!attachments.files.length) return null

  return (
    <div className="flex flex-wrap items-center gap-2 px-3 pt-2 pb-1.5 border-b border-border/40 bg-muted/20">
      {attachments.files.map((file) => (
        <AttachmentChip
          key={file.id}
          name={file.filename || "file"}
          contentType={file.mediaType}
          url={file.url}
          onRemove={() => attachments.remove(file.id)}
        />
      ))}
    </div>
  )
}

function UserAttachmentItem({
  name,
  contentType,
  url,
}: {
  name?: string
  contentType?: string
  url?: string
}) {
  const [imgError, setImgError] = React.useState(false)
  const displayName = name || "Document"
  const isPdf =
    contentType === "application/pdf" ||
    displayName.toLowerCase().endsWith(".pdf")
  const isImage = contentType?.startsWith("image/")
  const isCode = /\.(ts|js|py|json|csv|md|txt|sh)$/i.test(displayName)

  if (isImage && url && !imgError) {
    return (
      <div className="rounded-xl overflow-hidden border border-border/60 bg-muted/30 max-w-sm mt-1">
        <img
          src={url}
          alt={displayName}
          onError={() => setImgError(true)}
          className="max-h-60 w-auto object-contain rounded-lg"
        />
        {name && (
          <div className="px-2.5 py-1 text-[11px] font-mono text-muted-foreground truncate border-t border-border/40">
            {name}
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="flex items-center gap-2.5 rounded-xl border border-border/60 bg-background/80 p-2.5 max-w-sm shadow-xs mt-1">
      <div
        className={cn(
          "flex size-9 items-center justify-center rounded-lg shrink-0",
          isPdf
            ? "bg-rose-500/10 text-rose-500 border border-rose-500/20"
            : isCode
              ? "bg-emerald-500/10 text-emerald-500 border border-emerald-500/20"
              : "bg-cyan-500/10 text-cyan-500 border border-cyan-500/20"
        )}
      >
        {isPdf ? (
          <FileText className="size-4.5" strokeWidth={1.75} />
        ) : isCode ? (
          <FileCode2 className="size-4.5" strokeWidth={1.75} />
        ) : (
          <File className="size-4.5" strokeWidth={1.75} />
        )}
      </div>
      <div className="flex-1 min-w-0">
        <span className="block truncate text-xs font-semibold text-foreground">
          {displayName}
        </span>
        <span className="block text-[10px] text-muted-foreground uppercase font-mono">
          {isPdf ? "PDF Document" : isCode ? "Code / Data" : contentType || "File"}
        </span>
      </div>
      {url && (
        <a
          href={url}
          download={displayName}
          className="inline-flex size-7 items-center justify-center rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer shrink-0"
          title="Download attachment"
        >
          <Download className="size-3.5" strokeWidth={1.75} />
        </a>
      )}
    </div>
  )
}

function ComposerFooter({
  fileInputRef,
  handleFileChange,
  localAttachmentCount,
  onVoiceTranscript,
  isGenerating,
  isGroup,
  bots,
  selectedBotId,
  selectedBot,
  onSelectBot,
  promptText,
  onStop,
}: {
  fileInputRef: React.RefObject<HTMLInputElement | null>
  handleFileChange: (e: React.ChangeEvent<HTMLInputElement>) => void
  localAttachmentCount: number
  onVoiceTranscript: (transcript: string) => void
  isGenerating: boolean
  isGroup: boolean
  bots: Array<any>
  selectedBotId: string
  selectedBot: any
  onSelectBot: (botId: string) => void
  promptText: string
  onStop: () => void
}) {
  const promptAttachments = usePromptInputAttachments()
  const totalAttachmentCount = localAttachmentCount + promptAttachments.files.length
  const canSubmit = Boolean(promptText.trim()) || totalAttachmentCount > 0

  return (
    <PromptInputFooter className="items-center px-3 pb-2.5 pt-1 justify-between">
      <PromptInputTools className="flex items-center gap-1">
        <input
          type="file"
          ref={fileInputRef}
          className="hidden"
          multiple
          accept=".pdf,.txt,.md,.csv,.json,.ts,.js,.py,.doc,.docx,.png,.jpg,.jpeg,.webp,.sh"
          onChange={handleFileChange}
        />
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          title="Attach files (PDF, images, documents, code)"
          className="relative inline-flex items-center justify-center size-8 rounded-lg border border-neutral-200 dark:border-white/[0.1] bg-neutral-50/80 dark:bg-white/[0.04] text-neutral-700 dark:text-neutral-200 hover:text-neutral-950 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-white/[0.1] hover:border-neutral-300 dark:hover:border-white/[0.18] transition-colors cursor-pointer active:scale-95"
          aria-label="Attach files"
        >
          <PaperclipIcon className="size-4" strokeWidth={1.85} />
          {totalAttachmentCount > 0 && (
            <span className="absolute -top-1 -right-1 flex size-4 items-center justify-center rounded-full bg-neutral-900 dark:bg-white text-[10px] font-bold text-white dark:text-neutral-950 ring-2 ring-white dark:ring-[#1b1c20]">
              {totalAttachmentCount}
            </span>
          )}
        </button>
        <VoiceDictation
          onTranscript={onVoiceTranscript}
          disabled={isGenerating}
          className="h-8 px-2.5 rounded-lg text-xs"
        />
        {isGroup && bots.length > 1 && (
          <PromptInputSelect
            value={selectedBotId}
            onValueChange={(val: any) => {
              if (typeof val === "string") {
                onSelectBot(val)
              }
            }}
          >
            <PromptInputSelectTrigger className="h-8 min-w-[130px] max-w-[180px] gap-2 px-2.5 text-xs font-medium border border-border/70 dark:border-white/[0.08] bg-muted/50 dark:bg-white/[0.04] hover:bg-muted dark:hover:bg-white/[0.08] text-foreground transition-colors rounded-full cursor-pointer ml-1">
              <ChatAvatar
                seed={selectedBot?.avatar || selectedBot?.name || ""}
                className="size-4 rounded-full shrink-0"
              />
              <span className="truncate flex-1 text-left">
                {selectedBot?.name ?? "Pick bot"}
              </span>
              <span className="size-1.5 rounded-full bg-cyan-500 shrink-0" />
            </PromptInputSelectTrigger>
            <PromptInputSelectContent className="w-64 border-border bg-popover text-popover-foreground p-1.5 shadow-xl">
              {bots.map((b) => (
                <PromptInputSelectItem
                  key={b.id}
                  value={b.id}
                  className="cursor-pointer rounded-md py-2 px-2 hover:bg-accent/60"
                >
                  <div className="flex items-center gap-2.5 w-full">
                    <ChatAvatar
                      seed={b.avatar || b.name}
                      className="size-5 rounded-full shrink-0"
                    />
                    <div className="flex flex-col min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-medium text-xs text-foreground truncate">
                          {b.name}
                        </span>
                        <span className="text-[10px] text-cyan-600 dark:text-cyan-400 font-mono bg-cyan-500/10 px-1 rounded border border-cyan-500/20">
                          Ready
                        </span>
                      </div>
                      <span className="text-[11px] text-muted-foreground truncate">
                        {b.job}
                      </span>
                    </div>
                  </div>
                </PromptInputSelectItem>
              ))}
            </PromptInputSelectContent>
          </PromptInputSelect>
        )}
      </PromptInputTools>

      <button
        type="submit"
        disabled={!isGenerating && !canSubmit}
        onClick={(e) => {
          if (isGenerating) {
            e.preventDefault()
            onStop()
          }
        }}
        aria-label={isGenerating ? "Stop generating" : "Send message"}
        title={isGenerating ? "Stop generating" : "Send message"}
        className={cn(
          "inline-flex items-center justify-center size-8 rounded-lg transition-all duration-150 select-none shrink-0",
          isGenerating || canSubmit
            ? "bg-neutral-900 text-white hover:bg-neutral-800 dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-200 shadow-xs cursor-pointer active:scale-95"
            : "bg-neutral-200/90 text-neutral-500 dark:bg-white/[0.1] dark:text-neutral-400 cursor-not-allowed"
        )}
      >
        {isGenerating ? (
          <Square className="size-3 fill-current rounded-[2px]" />
        ) : (
          <ArrowUp className="size-4 stroke-[2.25]" />
        )}
      </button>
    </PromptInputFooter>
  )
}

function ChatView({
  chatId,
  bot,
  chat,
  bots,
  isGroup,
  selectedBotId,
  onSelectBot,
  transport,
  initialMessages,
}: {
  chatId: string
  bot?: ChatProps["bot"]
  chat?: ChatProps["chat"]
  bots: Array<any>
  isGroup: boolean
  selectedBotId: string
  onSelectBot: (botId: string) => void
  transport: DefaultChatTransport<UIMessage>
  initialMessages: UIMessage[]
}) {
  const {
    messages,
    sendMessage,
    addToolApprovalResponse,
    status,
    stop,
    error,
    regenerate,
    clearError,
  } = useChat({
    id: chatId,
    messages: initialMessages,
    transport,
    throttle: 40,
    sendAutomaticallyWhen: lastAssistantMessageIsCompleteWithApprovalResponses,
  })

  const selectedBot = bots.find((b) => b.id === selectedBotId) ?? bot
  const botName = selectedBot?.name || bot?.name || "AI Teammate"
  const botAvatar = selectedBot?.avatar || selectedBot?.name || bot?.avatar || bot?.name || chatId
  const isGenerating = status === "submitted" || status === "streaming"

  const fileInputRef = React.useRef<HTMLInputElement>(null)
  const [promptText, setPromptText] = React.useState("")
  const [useMiraEngine, setUseMiraEngine] = React.useState(true)
  const miraAgent = useMiraAgentStream(chatId)
  const [localAttachments, setLocalAttachments] = React.useState<
    Array<{ name: string; contentType: string; url: string; id: string }>
  >([])

  const handleVoiceTranscript = React.useCallback((transcript: string) => {
    setPromptText((prev) => {
      const trimmed = prev.trim()
      return trimmed ? `${trimmed} ${transcript}` : transcript
    })
  }, [])

  const inferContentType = (fileName: string, rawType?: string): string => {
    if (rawType && rawType !== "application/octet-stream" && rawType.trim()) return rawType
    const ext = fileName.toLowerCase().split(".").pop() || ""
    const mimeMap: Record<string, string> = {
      pdf: "application/pdf",
      png: "image/png",
      jpg: "image/jpeg",
      jpeg: "image/jpeg",
      webp: "image/webp",
      gif: "image/gif",
      svg: "image/svg+xml",
      txt: "text/plain",
      md: "text/markdown",
      markdown: "text/markdown",
      csv: "text/csv",
      json: "application/json",
      js: "text/javascript",
      ts: "text/typescript",
      jsx: "text/javascript",
      tsx: "text/typescript",
      py: "text/x-python",
      html: "text/html",
      css: "text/css",
      sh: "application/x-sh",
      bash: "application/x-sh",
      doc: "application/msword",
      docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    }
    return mimeMap[ext] || rawType || "application/octet-stream"
  }

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = e.target.files
    if (!selectedFiles || selectedFiles.length === 0) return

    const filePromises = Array.from(selectedFiles).map((file) => {
      return new Promise<{
        name: string
        contentType: string
        url: string
        id: string
      }>((resolve) => {
        const reader = new FileReader()
        reader.onload = () => {
          resolve({
            id: `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`,
            name: file.name,
            contentType: inferContentType(file.name, file.type),
            url: reader.result as string,
          })
        }
        reader.readAsDataURL(file)
      })
    })

    const newAttachments = await Promise.all(filePromises)
    setLocalAttachments((prev) => [...prev, ...newAttachments])
    if (fileInputRef.current) fileInputRef.current.value = ""
  }

  const handleRemoveAttachment = (id: string) => {
    setLocalAttachments((prev) => prev.filter((a) => a.id !== id))
  }

  // Deduplicate messages by ID to prevent any double-bubble ghost renders
  const uniqueMessages = React.useMemo(() => {
    const seen = new Set<string>()
    return messages.filter((m) => {
      if (!m.id) return true
      if (seen.has(m.id)) return false
      seen.add(m.id)
      return true
    })
  }, [messages])

  // Automatically switch active bot in composer when a handoff finishes
  React.useEffect(() => {
    if (!uniqueMessages.length) return
    const lastMsg = uniqueMessages[uniqueMessages.length - 1]
    if (lastMsg.role === "assistant") {
      for (const part of lastMsg.parts) {
        if (
          isToolUIPart(part) &&
          getToolName(part) === "handoff" &&
          part.state === "output-available" &&
          (part.output as any)?.targetBot?.id
        ) {
          const targetId = (part.output as any).targetBot.id
          if (targetId && targetId !== selectedBotId) {
            onSelectBot(targetId)
          }
        }
      }
    }
  }, [uniqueMessages, selectedBotId, onSelectBot])

  const buildMessageMetadata = React.useCallback(
    () => ({
      chatId,
      botId: selectedBot?.id,
      botName: selectedBot?.name,
      botJob: selectedBot?.job,
      botInstructions: selectedBot?.instructions ?? "",
      sandboxId: selectedBot?.sandboxId ?? "",
      isGroup,
      chatName: chat?.name ?? (isGroup ? "Group Chat" : undefined),
      groupMembers: bots.map((b) => ({
        id: b.id,
        name: b.name,
        job: b.job,
        instructions: b.instructions ?? undefined,
      })),
    }),
    [chatId, selectedBot, isGroup, chat?.name, bots]
  )

  return (
    <div className="relative flex flex-1 flex-col h-full min-h-0 overflow-hidden bg-background">
      <Conversation className="flex-1 min-h-0 overflow-y-auto">
        <ConversationContent className="mx-auto w-full max-w-3xl lg:max-w-4xl py-6 px-4 sm:px-6 space-y-6">
          {uniqueMessages.length === 0 ? (
            <ConversationEmptyState>
              <div className="flex flex-col items-center gap-4 max-w-md mx-auto py-8">
                {isGroup ? (
                  <GroupChatAvatar
                    bots={bots}
                    className="size-16 rounded-2xl mb-1 shadow-md"
                  />
                ) : (
                  <ChatAvatar
                    seed={botAvatar}
                    className="size-14 rounded-2xl mb-1 shadow-md"
                  />
                )}
                <div className="space-y-1.5 text-center">
                  <h3 className="font-semibold text-base sm:text-lg text-foreground">
                    {isGroup ? (chat?.name || "Group Chat") : `Talk with ${botName}`}
                  </h3>
                  <p className="text-muted-foreground text-xs sm:text-sm leading-relaxed max-w-sm mx-auto">
                    {isGroup
                      ? `Featuring ${bots.map((b) => b.name).join(", ")}. Pick a bot below or attach a document to start.`
                      : bot?.job
                        ? `${bot.job} — Ready to help you with your work.`
                        : "Send a message or attach a file to get started."}
                  </p>
                </div>

                {/* 1-Click 2026 Workflow Playbooks */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 w-full max-w-lg text-left">
                  <button
                    type="button"
                    onClick={() => {
                      sendMessage(
                        {
                          parts: [
                            {
                              type: "text",
                              text: "Run a Live Web QA Audit: open https://example.com in Chrome on the X11 desktop (DISPLAY=:0), inspect the layout with viewScreen, verify key elements, and publish a structured QA report with publishArtifact.",
                            },
                          ],
                        },
                        { metadata: buildMessageMetadata() }
                      )
                    }}
                    className="flex items-start gap-2.5 rounded-xl border border-border/80 bg-secondary/60 hover:bg-secondary px-3 py-2.5 text-xs transition-all cursor-pointer shadow-2xs hover:border-cyan-500/50 group active:scale-[0.99]"
                  >
                    <Globe className="size-4 text-cyan-400 shrink-0 mt-0.5 group-hover:scale-110 transition-transform" strokeWidth={1.75} />
                    <div className="min-w-0">
                      <div className="font-medium text-foreground">Live Web QA Audit</div>
                      <div className="text-[11px] text-muted-foreground truncate">Launch X11 Chrome + inspect UI</div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      sendMessage(
                        {
                          parts: [
                            {
                              type: "text",
                              text: "Inspect /workspace in the sandbox terminal, list files, check system/runtime tools (python3, node, git), and publish a workspace readiness summary via publishArtifact.",
                            },
                          ],
                        },
                        { metadata: buildMessageMetadata() }
                      )
                    }}
                    className="flex items-start gap-2.5 rounded-xl border border-border/80 bg-secondary/60 hover:bg-secondary px-3 py-2.5 text-xs transition-all cursor-pointer shadow-2xs hover:border-cyan-500/50 group active:scale-[0.99]"
                  >
                    <Wrench className="size-4 text-cyan-400 shrink-0 mt-0.5 group-hover:scale-110 transition-transform" strokeWidth={1.75} />
                    <div className="min-w-0">
                      <div className="font-medium text-foreground">Sandbox Diagnostics</div>
                      <div className="text-[11px] text-muted-foreground truncate">Audit /workspace & run checks</div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setPromptText(
                        "Extract the transcript from this YouTube tech talk and build a working prototype in /workspace: https://youtu.be/"
                      )
                    }}
                    className="flex items-start gap-2.5 rounded-xl border border-border/80 bg-secondary/60 hover:bg-secondary px-3 py-2.5 text-xs transition-all cursor-pointer shadow-2xs hover:border-cyan-500/50 group active:scale-[0.99]"
                  >
                    <PlayCircle className="size-4 text-cyan-400 shrink-0 mt-0.5 group-hover:scale-110 transition-transform" strokeWidth={1.75} />
                    <div className="min-w-0">
                      <div className="font-medium text-foreground">YouTube to Prototype</div>
                      <div className="text-[11px] text-muted-foreground truncate">Extract transcript + code in VM</div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="flex items-start gap-2.5 rounded-xl border border-border/80 bg-secondary/60 hover:bg-secondary px-3 py-2.5 text-xs transition-all cursor-pointer shadow-2xs hover:border-cyan-500/50 group active:scale-[0.99]"
                  >
                    <FileUp className="size-4 text-cyan-400 shrink-0 mt-0.5 group-hover:scale-110 transition-transform" strokeWidth={1.75} />
                    <div className="min-w-0">
                      <div className="font-medium text-foreground">Analyze Spec or Code</div>
                      <div className="text-[11px] text-muted-foreground truncate">Sync PDF, image, or file to VM</div>
                    </div>
                  </button>
                </div>
              </div>
            </ConversationEmptyState>
          ) : (
            uniqueMessages.map((message, messageIndex) => {
              let msgBot: any = null
              let userTargetBot: any = null

              if (message.role === "assistant") {
                const directBotId = (message as any).metadata?.botId
                if (directBotId) {
                  msgBot = bots.find((b) => b.id === directBotId)
                }
                if (!msgBot && (message as any).metadata?.botName) {
                  msgBot = bots.find(
                    (b) => b.name === (message as any).metadata?.botName
                  )
                }
                if (!msgBot) {
                  for (let i = messageIndex - 1; i >= 0; i--) {
                    if (uniqueMessages[i].role === "user") {
                      const userTargetId = (uniqueMessages[i] as any).metadata?.botId
                      if (userTargetId) {
                        msgBot = bots.find((b) => b.id === userTargetId)
                      }
                      if (!msgBot && (uniqueMessages[i] as any).metadata?.botName) {
                        msgBot = bots.find(
                          (b) => b.name === (uniqueMessages[i] as any).metadata?.botName
                        )
                      }
                      break
                    }
                  }
                }
                if (!msgBot) {
                  msgBot = selectedBot || bots[0] || bot
                }
              } else if (message.role === "user" && isGroup) {
                const directBotId = (message as any).metadata?.botId
                if (directBotId) {
                  userTargetBot = bots.find((b) => b.id === directBotId)
                }
                if (!userTargetBot && (message as any).metadata?.botName) {
                  userTargetBot = bots.find(
                    (b) => b.name === (message as any).metadata?.botName
                  )
                }
                if (!userTargetBot) {
                  for (let i = messageIndex + 1; i < uniqueMessages.length; i++) {
                    if (uniqueMessages[i].role === "assistant") {
                      const nextBotId = (uniqueMessages[i] as any).metadata?.botId
                      if (nextBotId) {
                        userTargetBot = bots.find((b) => b.id === nextBotId)
                      }
                      if (!userTargetBot && (uniqueMessages[i] as any).metadata?.botName) {
                        userTargetBot = bots.find(
                          (b) => b.name === (uniqueMessages[i] as any).metadata?.botName
                        )
                      }
                      break
                    }
                  }
                }
                if (!userTargetBot) {
                  userTargetBot = selectedBot || bots[0] || bot
                }
              }

              const msgBotAvatar = msgBot?.avatar || msgBot?.name || botAvatar
              const msgBotName = msgBot?.name || botName

              // Skip empty assistant messages (e.g. from prior network aborts)
              if (
                message.role === "assistant" &&
                (!message.parts ||
                  message.parts.length === 0 ||
                  message.parts.every(
                    (p) => p.type === "text" && !p.text?.trim()
                  ))
              ) {
                return null
              }

              const isConsecutiveUser =
                message.role === "user" &&
                messageIndex > 0 &&
                uniqueMessages[messageIndex - 1]?.role === "user"

              if (message.role === "user") {
                const expAttachments = ((message as any).experimental_attachments || []) as Array<{
                  name: string
                  contentType?: string
                  url?: string
                }>
                const partUrls = new Set(
                  (message.parts || [])
                    .filter((p) => p.type === "file")
                    .map((p: any) => (p as any).url)
                    .filter(Boolean)
                )

                return (
                  <div
                    key={message.id}
                    className={cn(
                      "flex w-full justify-end",
                      isConsecutiveUser && "-mt-4"
                    )}
                  >
                    <div className="max-w-[85%] sm:max-w-[75%] rounded-2xl bg-secondary text-secondary-foreground border border-border px-4 py-2.5 shadow-xs text-sm leading-relaxed space-y-2">
                      {/* Compact file badges from experimental_attachments */}
                      {expAttachments.map((att, attIdx) => {
                        if (att.url && partUrls.has(att.url)) return null
                        return (
                          <UserAttachmentItem
                            key={`exp-att-${attIdx}`}
                            name={att.name || "Attachment"}
                            contentType={att.contentType}
                            url={att.url}
                          />
                        )
                      })}

                      {message.parts.map((part, index) => {
                        if (part.type === "file") {
                          return (
                            <UserAttachmentItem
                              key={index}
                              name={(part as any).filename || "Document"}
                              contentType={part.mediaType}
                              url={(part as any).url}
                            />
                          )
                        }

                        if (part.type === "text") {
                          if (!part.text?.trim()) return null
                          return (
                            <div
                              key={index}
                              className="whitespace-pre-wrap break-words"
                            >
                              {isGroup && userTargetBot && index === 0 && (
                                <Badge
                                  variant="secondary"
                                  className="inline-flex items-center gap-1 h-5 pl-1 pr-1.5 mr-1.5 align-middle text-[11px] font-medium bg-background/80 border border-border/60 text-foreground shrink-0 max-w-[140px] select-none"
                                >
                                  <ChatAvatar
                                    seed={
                                      userTargetBot.avatar ||
                                      userTargetBot.name
                                    }
                                    className="size-3.5 rounded-full shrink-0"
                                  />
                                  <span className="truncate max-w-[90px]">
                                    @{userTargetBot.name}
                                  </span>
                                </Badge>
                              )}
                              <span>{part.text}</span>
                            </div>
                          )
                        }
                        return null
                      })}
                    </div>
                  </div>
                )
              }

              return (
                <div key={message.id} className="flex w-full justify-start gap-3">
                  <ChatAvatar
                    seed={msgBotAvatar}
                    alt={msgBotName}
                    className="size-8 rounded-xl shrink-0 mt-0.5 shadow-xs border border-border/50"
                  />
                  <div className="flex-1 min-w-0 w-full flex flex-col">
                    {isGroup && (
                      <span className="text-[11px] font-medium text-muted-foreground mb-1 pl-1 select-none">
                        {msgBotName}
                      </span>
                    )}
                    <div className="w-full text-foreground text-sm leading-relaxed space-y-3">
                      {(() => {
                        const groupedParts = groupMessageParts(message.parts || [])
                        let lastTextIdx = -1
                        for (let k = groupedParts.length - 1; k >= 0; k--) {
                          if (groupedParts[k].type === "text") {
                            lastTextIdx = k
                            break
                          }
                        }

                        return groupedParts.map((item, itemIdx) => {
                          if (item.type === "text") {
                            if (!item.text?.trim()) return null
                            const isLastMessage =
                              messageIndex === uniqueMessages.length - 1
                            const isLastPart = itemIdx === lastTextIdx
                            const isStreamingThis = isLastMessage && isGenerating

                            return (
                              <div key={item.key} className="relative inline-block w-full">
                                <MessageResponse
                                  mode={isStreamingThis ? "streaming" : "static"}
                                  isAnimating={isStreamingThis}
                                  animated={
                                    isStreamingThis
                                      ? { animation: "fadeIn", stagger: 20 }
                                      : false
                                  }
                                  caret={isStreamingThis ? "block" : undefined}
                                >
                                  {item.text}
                                </MessageResponse>
                                {isStreamingThis && isLastPart && (
                                  <span className="animate-typing-cursor" />
                                )}
                              </div>
                            )
                          }

                          if (item.type === "reasoning") {
                            return (
                              <Reasoning
                                key={item.key}
                                isStreaming={item.part.state === "streaming"}
                              >
                                <ReasoningTrigger />
                                <ReasoningContent>{item.part.text}</ReasoningContent>
                              </Reasoning>
                            )
                          }

                          if (item.type === "approval") {
                            return (
                              <ToolApprovalCard
                                key={item.key}
                                part={item.part}
                                onRespond={(approved, reason) =>
                                  addToolApprovalResponse({
                                    id: item.part.approval.id,
                                    approved,
                                    reason,
                                  })
                                }
                              />
                            )
                          }

                          if (item.type === "artifact") {
                            return (
                              <DeliverableArtifactCard
                                key={item.key}
                                output={item.part.output}
                              />
                            )
                          }

                          if (item.type === "showScreen" || item.type === "handoff") {
                            return (
                              <ToolPartView
                                key={item.key}
                                part={item.part}
                                sourceBot={msgBot}
                                onSelectBot={onSelectBot}
                              />
                            )
                          }

                          if (item.type === "toolGroup") {
                            return (
                              <ToolGroupView
                                key={item.key}
                                parts={item.parts}
                                sourceBot={msgBot}
                                onSelectBot={onSelectBot}
                              />
                            )
                          }

                          return null
                        })
                      })()}
                    </div>
                  </div>
                </div>
              )
            })
          )}

          {status === "submitted" && (
            <div className="flex w-full items-center gap-3 text-sm animate-in fade-in duration-200">
              <ChatAvatar
                seed={selectedBot?.avatar || selectedBot?.name || botAvatar}
                alt={selectedBot?.name || botName}
                className="size-8 rounded-xl shrink-0 shadow-xs border border-border/50"
              />
              <div className="flex items-center gap-2.5 text-xs text-muted-foreground">
                <div className="flex items-center gap-1">
                  <span className="size-1.5 rounded-full bg-muted-foreground/70 animate-bounce [animation-delay:-0.3s]" />
                  <span className="size-1.5 rounded-full bg-muted-foreground/70 animate-bounce [animation-delay:-0.15s]" />
                  <span className="size-1.5 rounded-full bg-muted-foreground/70 animate-bounce" />
                </div>
                <span className="font-medium text-muted-foreground">
                  {isGroup && selectedBot?.name
                    ? `${selectedBot.name} is thinking...`
                    : `${botName} is thinking...`}
                </span>
              </div>
            </div>
          )}

          {isGenerating &&
            (uniqueMessages[uniqueMessages.length - 1]?.role === "user" ||
              status === "submitted") && (
              <div className="flex items-center gap-2.5 px-2 py-1.5 text-xs text-muted-foreground">
                <span className="inline-block size-2 animate-pulse rounded-full bg-cyan-400 shadow-[0_0_8px_#06b6d4]" />
                <span>{botName} is thinking...</span>
              </div>
            )}

          {error && (
            <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-3.5 text-sm text-destructive shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 my-2">
              <div className="flex items-start gap-2.5">
                <AlertCircle className="size-4 shrink-0 text-destructive mt-0.5" strokeWidth={1.75} />
                <span className="leading-snug">
                  {error.message?.includes("Tool result is missing") ||
                    error.message?.includes("MissingToolResultsError")
                    ? "The previous action completed. Please click Retry to continue."
                    : error.message?.includes("503") ||
                      error.message?.includes("UNAVAILABLE") ||
                      error.message?.includes("high demand")
                      ? "The AI model is temporarily experiencing high demand. Please click Retry."
                      : error.message?.includes("429") ||
                        error.message?.includes("RESOURCE_EXHAUSTED")
                        ? "Rate limit reached. Please wait a moment and click Retry."
                        : error.message?.includes("Minified React error") ||
                          error.message?.includes("Server Components render") ||
                          error.message?.includes("digest")
                          ? "Could not establish a connection to the chat service. Please check your network and try again."
                          : error.message ||
                          "An error occurred while generating the response. Please try again."}
                </span>
              </div>
              <div className="flex items-center gap-2 self-end sm:self-auto shrink-0">
                {typeof regenerate === "function" && (
                  <button
                    type="button"
                    onClick={() => regenerate()}
                    className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium rounded-lg border border-destructive/40 bg-destructive/15 text-destructive hover:bg-destructive/25 transition-colors cursor-pointer"
                  >
                    <RotateCcw className="size-3" strokeWidth={1.75} />
                    Retry
                  </button>
                )}
                {typeof clearError === "function" && (
                  <button
                    type="button"
                    onClick={() => clearError()}
                    className="p-1 rounded-md text-destructive/70 hover:text-destructive hover:bg-destructive/15 transition-colors cursor-pointer"
                    title="Dismiss"
                    aria-label="Dismiss error"
                  >
                    <X className="size-3.5" strokeWidth={1.75} />
                  </button>
                )}
              </div>
            </div>
          )}
          {miraAgent.messages.map((m) => (
            <Message key={m.id} from={m.role}>
              <MessageContent>
                {m.thoughts && m.thoughts.length > 0 && (
                  <Reasoning isStreaming={miraAgent.isStreaming}>
                    <ReasoningTrigger />
                    <ReasoningContent>
                      {m.thoughts.join("\n")}
                    </ReasoningContent>
                  </Reasoning>
                )}
                {m.content && <MessageResponse>{m.content}</MessageResponse>}
              </MessageContent>
            </Message>
          ))}

          {miraAgent.pendingApproval && (
            <div className="mx-auto w-full max-w-2xl rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 text-sm">
              <div className="flex items-center gap-2 font-medium text-amber-400">
                <ShieldAlert className="size-4" />
                <span>Approval Required: {miraAgent.pendingApproval.tool_name}</span>
              </div>
              {miraAgent.pendingApproval.reason && (
                <p className="mt-1 text-xs text-muted-foreground">{miraAgent.pendingApproval.reason}</p>
              )}
              <pre className="mt-2 overflow-x-auto rounded-md bg-background/80 p-2 text-xs">
                {JSON.stringify(miraAgent.pendingApproval.arguments, null, 2)}
              </pre>
              <div className="mt-3 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => miraAgent.resolveApproval(true, "Approved by user in UI")}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-500 cursor-pointer"
                >
                  <Check className="size-3.5" />
                  Approve
                </button>
                <button
                  type="button"
                  onClick={() => miraAgent.resolveApproval(false, "Rejected by user in UI")}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-destructive/40 bg-destructive/15 px-3 py-1.5 text-xs font-medium text-destructive hover:bg-destructive/25 cursor-pointer"
                >
                  <X className="size-3.5" />
                  Reject
                </button>
              </div>
            </div>
          )}

          {miraAgent.error && (
            <div className="mx-auto w-full max-w-2xl rounded-xl border border-destructive/35 bg-destructive/10 px-4 py-3 text-xs text-destructive">
              {miraAgent.error}
            </div>
          )}
        </ConversationContent>

        <ConversationScrollButton />
      </Conversation>

      <div className="bg-gradient-to-t from-background via-background/95 to-transparent px-3 pb-3.5 pt-2 sm:px-6 sm:pb-5 shrink-0">
        <div className="mx-auto w-full max-w-3xl lg:max-w-4xl">
          <PromptInput
            className="rounded-[22px] border border-neutral-300/90 dark:border-white/[0.14] bg-white dark:bg-[#1b1c20] shadow-[0_2px_14px_-2px_rgba(0,0,0,0.08),0_1px_3px_rgba(0,0,0,0.05)] dark:shadow-[0_12px_36px_-10px_rgba(0,0,0,0.7)] focus-within:border-neutral-400 dark:focus-within:border-white/[0.28] focus-within:shadow-[0_4px_20px_-2px_rgba(0,0,0,0.12)] dark:focus-within:shadow-[0_14px_40px_-10px_rgba(0,0,0,0.8)] transition-all duration-200 overflow-hidden"
            accept=".pdf,.doc,.docx,.txt,.csv,.json,.md,.png,.jpg,.jpeg,.webp"
            multiple
            globalDrop
            onSubmit={({ text, files }) => {
              const trimmed = (promptText || text || "").trim()
              const allFiles = [
                ...localAttachments.map((a) => ({
                  filename: a.name,
                  mediaType: a.contentType,
                  url: a.url,
                })),
                ...(files || []).map((f) => ({
                  filename: f.filename,
                  mediaType: f.mediaType || "application/octet-stream",
                  url: f.url,
                })),
              ]

              if (!trimmed && allFiles.length === 0) return
              if (isGenerating) return

              const parts: Array<any> = []
              for (const f of allFiles) {
                parts.push({
                  type: "file",
                  mediaType: f.mediaType,
                  url: f.url,
                  filename: f.filename,
                })
              }
              if (trimmed) {
                parts.push({ type: "text", text: trimmed })
              } else if (allFiles.length > 0) {
                parts.push({
                  type: "text",
                  text: `Please analyze and summarize the attached ${allFiles.length === 1 ? allFiles[0].filename : `${allFiles.length} files`
                    }.`,
                })
              }

              if (useMiraEngine && trimmed) {
                setPromptText("")
                setLocalAttachments([])
                void miraAgent.sendMessage(trimmed)
                return
              }

              sendMessage(
                {
                  parts,
                  experimental_attachments: allFiles.map((f) => ({
                    name: f.filename,
                    contentType: f.mediaType,
                    url: f.url,
                  })),
                } as any,
                {
                  metadata: buildMessageMetadata(),
                }
              )
              setPromptText("")
              setLocalAttachments([])
            }}
          >
            {/* Display local uploaded attachments chips with remove button */}
            {localAttachments.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 px-3 pt-2.5 pb-2 border-b border-border/40 bg-muted/20 max-h-32 overflow-y-auto scrollbar-thin">
                {localAttachments.map((att) => (
                  <AttachmentChip
                    key={att.id}
                    id={att.id}
                    name={att.name}
                    contentType={att.contentType}
                    url={att.url}
                    onRemove={() => handleRemoveAttachment(att.id)}
                  />
                ))}
              </div>
            )}
            <PromptAttachmentsPreview />
            <PromptInputBody>
              <PromptInputTextarea
                value={promptText}
                onChange={(e) => setPromptText(e.target.value)}
                placeholder={
                  isGroup
                    ? `Message ${selectedBot?.name ?? "group"}...`
                    : `Message ${botName}...`
                }
                className="min-h-[48px] max-h-44 resize-none font-sans text-[15px] leading-6 px-4 pt-3.5 pb-1.5 placeholder:text-neutral-500 dark:placeholder:text-neutral-400 text-neutral-900 dark:text-neutral-100 border-0 bg-transparent focus:outline-none focus:ring-0"
              />
            </PromptInputBody>
            <ComposerFooter
              fileInputRef={fileInputRef}
              handleFileChange={handleFileChange}
              localAttachmentCount={localAttachments.length}
              onVoiceTranscript={handleVoiceTranscript}
              isGenerating={isGenerating}
              isGroup={isGroup}
              bots={bots}
              selectedBotId={selectedBotId}
              selectedBot={selectedBot}
              onSelectBot={onSelectBot}
              promptText={promptText}
              onStop={stop}
            />
          </PromptInput>
        </div>
      </div>
    </div>
  )
}

export function getToolName(part: any): string {
  if (part.type === "dynamic-tool") return part.toolName
  if (typeof part.type === "string" && part.type.startsWith("tool-")) {
    return part.type.slice(5)
  }
  return part.type || "tool"
}

export function getToolDisplayInfo(toolName: string, input: any) {
  switch (toolName) {
    case "bash":
      return {
        title: input?.command ? `$ ${input.command}` : "Run bash command",
        icon: TerminalIcon,
      }
    case "webSearch":
      return {
        title: input?.query ? `Search web: "${input.query}"` : "Search web",
        icon: Search,
      }
    case "searchImages":
      return {
        title: input?.query ? `Search images: "${input.query}"` : "Search images",
        icon: Sparkles,
      }
    case "fetchUrl":
      return {
        title: input?.url
          ? `Fetch web: ${input.url.length > 40 ? input.url.slice(0, 40) + "..." : input.url}`
          : "Fetch web page",
        icon: Globe,
      }
    case "readFile":
      return {
        title: `Read ${input?.path || "file"}`,
        icon: FileText,
      }
    case "writeFile":
      return {
        title: `Write ${input?.path || "file"}`,
        icon: FileCode2,
      }
    case "listFiles":
      return {
        title: `List files: ${input?.path || "."}`,
        icon: FolderCode,
      }
    case "mouseClick":
      return {
        title: `Mouse click (${input?.x ?? 0}, ${input?.y ?? 0})${input?.button ? ` [${input.button}]` : ""}${input?.double ? " (double)" : ""}`,
        icon: MousePointerClick,
      }
    case "mouseMove":
      return {
        title: `Mouse move to (${input?.x ?? 0}, ${input?.y ?? 0})`,
        icon: MousePointer,
      }
    case "mouseScroll":
      return {
        title: `Mouse scroll ${input?.direction || "down"} (${input?.amount || 1})`,
        icon: ArrowUpDown,
      }
    case "keyboardType":
      return {
        title: `Type "${input?.text && input.text.length > 25 ? input.text.slice(0, 25) + "..." : input?.text || ""}"`,
        icon: Keyboard,
      }
    case "keyboardPress":
      return {
        title: `Press key ${input?.modifiers?.length ? input.modifiers.join("+") + "+" : ""}${input?.key || ""}`,
        icon: Command,
      }
    case "showScreen":
      return {
        title: "Desktop Screen",
        icon: MonitorDot,
      }
    case "handoff":
      return {
        title: `Hand off to ${input?.targetBotName || "teammate"}`,
        icon: ArrowRightLeft,
      }
    case "getMemory":
      return {
        title: "Recall memory (MEMORY.md)",
        icon: BrainCircuit,
      }
    case "setMemory":
      return {
        title:
          input?.mode === "replace"
            ? "Update memory (MEMORY.md)"
            : "Save to memory (MEMORY.md)",
        icon: Database,
      }
    default:
      return {
        title: toolName,
        icon: Cpu,
      }
  }
}

export type GroupedMessagePart =
  | { type: "text"; text: string; key: string }
  | { type: "reasoning"; part: any; key: string }
  | { type: "approval"; part: any; key: string }
  | { type: "artifact"; part: any; key: string }
  | { type: "showScreen"; part: any; key: string }
  | { type: "handoff"; part: any; key: string }
  | { type: "toolGroup"; parts: any[]; key: string }

export function groupMessageParts(parts: any[]): GroupedMessagePart[] {
  const grouped: GroupedMessagePart[] = []
  let currentToolGroup: any[] = []

  const flushToolGroup = () => {
    if (currentToolGroup.length > 0) {
      grouped.push({
        type: "toolGroup",
        parts: [...currentToolGroup],
        key: `tool-group-${grouped.length}-${currentToolGroup[0]?.toolCallId || Math.random()}`,
      })
      currentToolGroup = []
    }
  }

  for (let i = 0; i < parts.length; i++) {
    const part = parts[i]
    if (part.type === "text") {
      flushToolGroup()
      if (part.text?.trim()) {
        grouped.push({ type: "text", text: part.text, key: `text-${i}` })
      }
    } else if (part.type === "reasoning") {
      flushToolGroup()
      grouped.push({ type: "reasoning", part, key: `reasoning-${i}` })
    } else if (isToolUIPart(part)) {
      const toolName = getToolName(part)
      if (toolName === "viewScreen") {
        // internal only, never rendered in chat
        continue
      }
      if (part.state === "approval-requested" && part.approval?.id) {
        flushToolGroup()
        grouped.push({ type: "approval", part, key: `approval-${i}` })
      } else if (
        toolName === "publishArtifact" &&
        part.state === "output-available" &&
        (part.output as any)?.success
      ) {
        flushToolGroup()
        grouped.push({ type: "artifact", part, key: `artifact-${i}` })
      } else if (
        toolName === "showScreen" &&
        part.state === "output-available" &&
        (part.output as any)?.screenshot
      ) {
        flushToolGroup()
        grouped.push({ type: "showScreen", part, key: `screen-${i}` })
      } else if (toolName === "handoff") {
        flushToolGroup()
        grouped.push({ type: "handoff", part, key: `handoff-${i}` })
      } else {
        currentToolGroup.push(part)
      }
    }
  }

  flushToolGroup()
  return grouped
}

export function ToolGroupView({
  parts,
  sourceBot,
  onSelectBot,
}: {
  parts: any[]
  sourceBot?: any
  onSelectBot?: (botId: string) => void
}) {
  const isAnyRunning = parts.some(
    (p) =>
      p.state === "input-available" ||
      p.state === "input-streaming" ||
      p.state === "call"
  )

  const [isOpen, setIsOpen] = React.useState(isAnyRunning)

  React.useEffect(() => {
    if (isAnyRunning) {
      setIsOpen(true)
    }
  }, [isAnyRunning])

  if (parts.length === 0) return null

  // Single tool call: render standard compact ToolPartView directly
  if (parts.length === 1) {
    return (
      <ToolPartView
        part={parts[0]}
        sourceBot={sourceBot}
        onSelectBot={onSelectBot}
      />
    )
  }

  // Multiple tool calls: generate a concise Gemini / ChatGPT style activity bar
  const searches = parts.filter(
    (p) => getToolName(p) === "webSearch" || getToolName(p) === "searchImages"
  )
  const bashCommands = parts.filter((p) => getToolName(p) === "bash")
  const desktopActions = parts.filter((p) =>
    [
      "mouseClick",
      "mouseMove",
      "mouseScroll",
      "keyboardType",
      "keyboardPress",
    ].includes(getToolName(p))
  )

  let summaryTitle = `${parts.length} actions completed`
  let IconComponent = Sparkles

  if (searches.length === parts.length) {
    const webCount = parts.filter((p) => getToolName(p) === "webSearch").length
    const imgCount = parts.filter((p) => getToolName(p) === "searchImages").length
    if (imgCount > 0 && webCount > 0) {
      summaryTitle = `Researched web & ${imgCount} image ${imgCount === 1 ? "query" : "queries"}`
    } else if (imgCount > 0) {
      summaryTitle = `Searched ${imgCount} image ${imgCount === 1 ? "source" : "sources"}`
    } else {
      summaryTitle = `Searched web (${webCount} ${webCount === 1 ? "query" : "queries"})`
    }
    IconComponent = Search
  } else if (bashCommands.length === parts.length) {
    summaryTitle = `Executed ${bashCommands.length} terminal ${bashCommands.length === 1 ? "command" : "commands"}`
    IconComponent = TerminalIcon
  } else if (desktopActions.length > 0) {
    summaryTitle = `Performed ${parts.length} desktop & terminal actions`
    IconComponent = MonitorDot
  }

  const activeRunningTool = parts.find(
    (p) =>
      p.state === "input-available" ||
      p.state === "input-streaming" ||
      p.state === "call"
  )
  const activeRunningInfo = activeRunningTool
    ? getToolDisplayInfo(getToolName(activeRunningTool), activeRunningTool.input)
    : null

  return (
    <div className="w-full max-w-3xl my-1.5 not-prose">
      {/* Sleek Gemini / ChatGPT style activity toggle bar */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        className={cn(
          "flex items-center justify-between w-full px-3 py-1.5 rounded-xl border text-xs transition-all duration-150 cursor-pointer select-none shadow-2xs group",
          isAnyRunning
            ? "border-cyan-500/40 bg-cyan-500/5 ring-1 ring-cyan-500/20 text-cyan-400"
            : "border-border/60 bg-card/60 hover:bg-card/90 text-foreground"
        )}
      >
        <div className="flex items-center gap-2 min-w-0">
          <div
            className={cn(
              "flex size-5 shrink-0 items-center justify-center rounded-md border shadow-2xs",
              isAnyRunning
                ? "bg-cyan-500/15 border-cyan-500/30 text-cyan-400"
                : "bg-secondary text-cyan-500 border-border/70"
            )}
          >
            {isAnyRunning ? (
              <span className="size-2 rounded-full bg-cyan-400 animate-ping" />
            ) : (
              <IconComponent className="size-3 text-cyan-500" strokeWidth={1.75} />
            )}
          </div>
          <span className="font-medium text-xs truncate">
            {isAnyRunning && activeRunningInfo?.title
              ? `Running: ${activeRunningInfo.title}`
              : summaryTitle}
          </span>
          <span className="text-[10px] text-muted-foreground font-mono bg-muted/60 px-1.5 py-0.5 rounded border border-border/40 shrink-0">
            {isAnyRunning ? "In progress" : `${parts.length} steps`}
          </span>
        </div>
        <div className="flex items-center gap-1.5 shrink-0 text-muted-foreground group-hover:text-foreground">
          <span className="text-[10px] hidden sm:inline text-muted-foreground/70 font-mono">
            {isOpen ? "Hide activity" : "View activity"}
          </span>
          <ChevronDown
            className={cn(
              "size-3.5 transition-transform duration-200",
              isOpen && "rotate-180"
            )}
            strokeWidth={1.75}
          />
        </div>
      </button>

      {/* Expanded timeline view */}
      {isOpen && (
        <div className="mt-1.5 ml-2.5 pl-3 border-l-2 border-border/60 space-y-0.5 animate-in fade-in slide-in-from-top-1 duration-200">
          {parts.map((p, idx) => (
            <ToolPartView
              key={p.toolCallId || `part-${idx}`}
              part={p}
              sourceBot={sourceBot}
              onSelectBot={onSelectBot}
              nested
            />
          ))}
        </div>
      )}
    </div>
  )
}

export function ToolApprovalCard({
  part,
  onRespond,
}: {
  part: any
  onRespond: (approved: boolean, reason?: string) => void
}) {
  const [responded, setResponded] = React.useState<"approved" | "rejected" | null>(null)
  const toolName = getToolName(part)
  const commandText =
    typeof part.input?.command === "string"
      ? part.input.command
      : JSON.stringify(part.input ?? {}, null, 2)

  return (
    <div className="my-2.5 rounded-xl border border-amber-500/40 bg-amber-500/5 p-3.5 shadow-xs">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2 text-amber-500">
          <ShieldAlert className="size-4 shrink-0" strokeWidth={1.85} />
          <span className="text-xs font-semibold uppercase tracking-wider">
            Human-in-the-Loop Approval Required
          </span>
        </div>
        <Badge variant="outline" className="text-[10px] font-mono border-amber-500/30 text-amber-500">
          {toolName}
        </Badge>
      </div>
      <p className="mt-1.5 text-xs text-muted-foreground">
        This command modifies state or executes a high-risk operation in the sandbox. Review before running:
      </p>
      <pre className="mt-2 rounded-lg border border-border bg-muted/60 px-3 py-2 font-mono text-xs text-foreground overflow-x-auto">
        {commandText}
      </pre>
      <div className="mt-3 flex items-center gap-2">
        <button
          type="button"
          disabled={responded !== null}
          onClick={() => {
            setResponded("approved")
            onRespond(true)
          }}
          className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-600 disabled:opacity-50 px-3 py-1.5 text-xs font-semibold text-slate-950 transition-colors cursor-pointer"
        >
          <Check className="size-3.5" strokeWidth={2} />
          <span>{responded === "approved" ? "Approved" : "Approve & Run"}</span>
        </button>
        <button
          type="button"
          disabled={responded !== null}
          onClick={() => {
            setResponded("rejected")
            onRespond(false, "User rejected high-risk command execution.")
          }}
          className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background hover:bg-destructive/10 hover:text-destructive hover:border-destructive/40 disabled:opacity-50 px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors cursor-pointer"
        >
          <X className="size-3.5" strokeWidth={2} />
          <span>{responded === "rejected" ? "Rejected" : "Reject"}</span>
        </button>
      </div>
    </div>
  )
}

export function DeliverableArtifactCard({ output }: { output: any }) {
  const [expanded, setExpanded] = React.useState(true)
  const [copied, setCopied] = React.useState(false)

  const handleCopy = () => {
    if (!output?.content) return
    navigator.clipboard.writeText(output.content)
    setCopied(true)
    setTimeout(() => setCopied(false), 1800)
  }

  return (
    <div className="my-3 overflow-hidden rounded-xl border border-cyan-500/25 bg-card shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/70 bg-muted/40 px-3.5 py-2.5">
        <div className="flex items-center gap-2 min-w-0">
          <FileCheck2 className="size-4 text-cyan-500 shrink-0" strokeWidth={1.85} />
          <span className="text-xs font-semibold text-foreground truncate">
            {output?.title || "Deliverable"}
          </span>
          <Badge variant="secondary" className="text-[10px] font-mono uppercase">
            {output?.kind || "report"}
          </Badge>
        </div>
        <div className="flex items-center gap-2">
          {output?.filePath && (
            <span className="hidden sm:inline-block rounded-md bg-background/80 border border-border px-2 py-0.5 font-mono text-[11px] text-muted-foreground">
              {output.filePath}
            </span>
          )}
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1 rounded-md border border-border bg-background px-2 py-1 text-[11px] text-muted-foreground hover:text-foreground cursor-pointer transition-colors"
          >
            {copied ? <Check className="size-3 text-emerald-500" /> : <Copy className="size-3" />}
            <span>{copied ? "Copied" : "Copy"}</span>
          </button>
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="inline-flex items-center gap-1 rounded-md border border-border bg-background px-2 py-1 text-[11px] text-muted-foreground hover:text-foreground cursor-pointer transition-colors"
          >
            <ChevronDown className={cn("size-3 transition-transform", expanded && "rotate-180")} />
            <span>{expanded ? "Hide" : "Preview"}</span>
          </button>
        </div>
      </div>
      {output?.summary && (
        <div className="px-3.5 py-2 text-xs text-muted-foreground border-b border-border/40 bg-background/40">
          {output.summary}
        </div>
      )}
      {expanded && output?.content && (
        <div className="px-3.5 py-3 text-xs leading-relaxed max-h-96 overflow-y-auto">
          <MessageResponse mode="static">{output.content}</MessageResponse>
        </div>
      )}
    </div>
  )
}

export function ToolPartView({
  part,
  sourceBot,
  onSelectBot,
  nested = false,
}: {
  part: any
  sourceBot?: any
  onSelectBot?: (botId: string) => void
  nested?: boolean
}) {
  const toolName = getToolName(part)
  const [isOpen, setIsOpen] = React.useState(part.state !== "output-available")

  React.useEffect(() => {
    if (part.state === "output-available") {
      setIsOpen(false)
    }
  }, [part.state])

  // 1. viewScreen: "never rendered in chat"
  if (toolName === "viewScreen") {
    return null
  }

  // 2. handoff: specialized collaborative UI
  if (toolName === "handoff") {
    const targetName =
      part.output?.targetBot?.name || part.input?.targetBotName || "Teammate"
    const targetJob = part.output?.targetBot?.job || "AI Teammate"
    const targetId = part.output?.targetBot?.id || part.input?.targetBotId
    const reason = part.output?.reason || part.input?.reason
    const isError =
      part.state === "output-error" ||
      (part.state === "output-available" && !part.output?.success)

    if (isError) {
      return (
        <div className="my-2.5 flex items-center gap-2.5 rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive">
          <ArrowRightLeft className="size-4 shrink-0" strokeWidth={1.75} />
          <span>
            Handoff error:{" "}
            {part.errorText || part.output?.error || "Failed to hand off"}
          </span>
        </div>
      )
    }

    return (
      <div className="my-3 overflow-hidden rounded-xl border border-cyan-500/25 bg-cyan-500/5 dark:bg-cyan-950/20 p-3.5 shadow-xs transition-all duration-200 hover:border-cyan-500/40">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex items-center -space-x-1.5 shrink-0">
              <ChatAvatar
                seed={sourceBot?.avatar || sourceBot?.name || "agent"}
                className="size-7 rounded-lg border border-background shadow-xs z-10"
              />
              <div className="flex size-6 items-center justify-center rounded-full bg-cyan-500/20 text-cyan-500 border border-cyan-500/30 z-20 shadow-xs">
                <ArrowRightLeft className="size-3 animate-pulse" strokeWidth={1.75} />
              </div>
              <ChatAvatar
                seed={targetName}
                className="size-7 rounded-lg border border-background shadow-xs z-30"
              />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-xs font-semibold text-foreground">
                  {sourceBot?.name || "Agent"}
                </span>
                <span className="text-[10px] text-muted-foreground">handed off to</span>
                <span className="text-xs font-semibold text-cyan-600 dark:text-cyan-400">
                  {targetName}
                </span>
                <span className="rounded-full bg-cyan-500/15 px-2 py-0.5 text-[10px] font-medium text-cyan-600 dark:text-cyan-400 border border-cyan-500/20">
                  Active
                </span>
              </div>
              <p className="text-[11px] text-muted-foreground mt-0.5 truncate">
                Role: <span className="text-foreground/90 font-medium">{targetJob}</span>
              </p>
            </div>
          </div>
          {onSelectBot && targetId && (
            <button
              type="button"
              onClick={() => onSelectBot(targetId)}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-cyan-500/30 bg-cyan-500/15 px-3 py-1.5 text-xs font-medium text-cyan-700 dark:text-cyan-300 hover:bg-cyan-500/25 hover:border-cyan-500/60 transition-all cursor-pointer shadow-xs active:scale-95 shrink-0"
            >
              <ChatAvatar seed={targetName} className="size-3.5 rounded-xs" />
              <span>Switch to {targetName}</span>
            </button>
          )}
        </div>
        {reason && (
          <div className="mt-2.5 rounded-lg bg-muted/40 px-3 py-2 text-xs text-muted-foreground border border-border font-mono">
            <span className="text-foreground font-sans font-medium">Handoff reason: </span>
            {reason}
          </div>
        )}
      </div>
    )
  }

  // 3. showScreen: "rendered in chat"
  if (toolName === "showScreen") {
    if (part.state === "output-available" && part.output?.screenshot) {
      const screenshotData = `data:image/png;base64,${part.output.screenshot}`
      return (
        <div className="my-3 overflow-hidden rounded-xl border border-border bg-card shadow-xs">
          <div className="flex items-center justify-between border-b border-border bg-muted/40 px-3.5 py-2 text-xs font-medium text-muted-foreground select-none">
            <span className="flex items-center gap-2 text-foreground font-semibold">
              <MonitorDot className="size-4 text-cyan-400" strokeWidth={1.75} />
              Desktop Screen
            </span>
            <div className="flex items-center gap-2">
              {part.output?.sizeBytes && (
                <span className="text-[11px] text-muted-foreground font-mono">
                  {(part.output.sizeBytes / 1024).toFixed(1)} KB
                </span>
              )}
              <a
                href={screenshotData}
                download="desktop-screenshot.png"
                className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs hover:bg-muted transition-colors text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <Download className="size-3.5" strokeWidth={1.75} />
                <span>Save</span>
              </a>
            </div>
          </div>
          <div className="relative aspect-video max-h-[500px] w-full overflow-hidden bg-muted/20 flex items-center justify-center p-1.5">
            <img
              src={screenshotData}
              alt="Sandbox desktop screenshot"
              className="h-full w-full object-contain rounded-lg border border-border/50"
            />
          </div>
        </div>
      )
    }

    if (
      part.state === "output-error" ||
      (part.state === "output-available" && !part.output?.success)
    ) {
      return (
        <div className="my-2.5 rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive flex items-center gap-2">
          <MonitorDot className="size-4 shrink-0" strokeWidth={1.75} />
          <span>
            Failed to capture screen:{" "}
            {part.errorText || part.output?.error || "Unknown error"}
          </span>
        </div>
      )
    }

    return (
      <div className="my-2.5 flex items-center gap-2 rounded-xl border border-border bg-card px-3.5 py-2.5 text-xs text-muted-foreground animate-pulse">
        <MonitorDot className="size-4 text-cyan-400" strokeWidth={1.75} />
        <span>Capturing desktop screen...</span>
      </div>
    )
  }

  // 4. bash: specialized terminal output
  if (toolName === "bash") {
    const { title, icon } = getToolDisplayInfo(toolName, part.input)
    return (
      <Tool open={isOpen} onOpenChange={setIsOpen} state={part.state} nested={nested}>
        <ToolHeader
          title={title}
          type={part.type as any}
          state={part.state}
          toolName={part.type === "dynamic-tool" ? part.toolName : undefined}
          icon={icon}
        />
        <ToolContent>
          {part.input?.command && (
            <div className="space-y-1">
              <h4 className="font-medium text-muted-foreground text-[10px] uppercase tracking-wider font-mono">
                Command
              </h4>
              <div className="rounded bg-muted/40 border border-border/60 px-2.5 py-1.5 font-mono text-[11px] text-cyan-600 dark:text-cyan-400 break-all">
                $ {part.input.command}
              </div>
            </div>
          )}
          {part.output?.stdout ? (
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <h4 className="font-medium text-muted-foreground text-[10px] uppercase tracking-wider font-mono">
                  Output
                </h4>
                {typeof part.output.exitCode === "number" && (
                  <span className="text-[10px] text-muted-foreground font-mono">
                    exit code: {part.output.exitCode}
                  </span>
                )}
              </div>
              <Terminal output={part.output.stdout}>
                <TerminalHeader>
                  <TerminalTitle>Terminal</TerminalTitle>
                  <TerminalActions>
                    <TerminalCopyButton />
                  </TerminalActions>
                </TerminalHeader>
                <TerminalContent />
              </Terminal>
            </div>
          ) : (
            <ToolOutput output={part.output} errorText={part.errorText} />
          )}
        </ToolContent>
      </Tool>
    )
  }

  // 5. searchImages: specialized visual thumbnail gallery
  if (toolName === "searchImages") {
    const { title, icon } = getToolDisplayInfo(toolName, part.input)
    const images = (part.output as any)?.images || []
    return (
      <Tool open={isOpen} onOpenChange={setIsOpen} state={part.state} nested={nested}>
        <ToolHeader
          title={title}
          type={part.type as any}
          state={part.state}
          toolName={part.type === "dynamic-tool" ? part.toolName : undefined}
          icon={icon}
        />
        <ToolContent>
          {images.length > 0 ? (
            <div className="space-y-1.5">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-0.5">
                {images.map((img: any, idx: number) => (
                  <a
                    key={idx}
                    href={img.sourceUrl || img.imageUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group relative block aspect-video overflow-hidden rounded-md border border-border/80 bg-muted/40 hover:border-cyan-500/50 transition-all shadow-2xs"
                  >
                    <img
                      src={img.imageUrl}
                      alt={img.title || "Image"}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform group-hover:scale-105"
                    />
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent p-1">
                      <span className="block truncate text-[9px] font-medium text-white/90">
                        {img.title}
                      </span>
                    </div>
                  </a>
                ))}
              </div>
            </div>
          ) : (
            <ToolOutput output={part.output} errorText={part.errorText} />
          )}
        </ToolContent>
      </Tool>
    )
  }

  // 6. All other tools (readFile, writeFile, listFiles, mouse, keyboard)
  const { title, icon } = getToolDisplayInfo(toolName, part.input)
  return (
    <Tool open={isOpen} onOpenChange={setIsOpen} state={part.state} nested={nested}>
      <ToolHeader
        title={title}
        type={part.type as any}
        state={part.state}
        toolName={part.type === "dynamic-tool" ? part.toolName : undefined}
        icon={icon}
      />
      <ToolContent>
        {part.input && <ToolInput input={part.input} />}
        <ToolOutput output={part.output} errorText={part.errorText} />
      </ToolContent>
    </Tool>
  )
}

