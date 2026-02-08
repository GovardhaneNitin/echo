import { useState } from "react";
import { User, Trash2 } from "lucide-react";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";
import { cn } from "@/lib/utils";
import ReactMarkdown from "react-markdown";

interface MessageResponse {
  id: string;
  sessionId: string;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
}

interface ChatMessageProps {
  message: MessageResponse;
  onDelete?: (id: string) => void;
}

export function ChatMessage({ message, onDelete }: ChatMessageProps) {
  const isUser = message.role === "user";

  const messageContent = (
    <div
      className={cn(
        "message-appear flex gap-3 p-4",
        isUser ? "flex-row-reverse" : "flex-row",
      )}
      data-testid={`message-${message.id}`}
    >
      <div
        className={cn(
          "flex items-center justify-center w-8 h-8 rounded-lg shrink-0",
          isUser ? "bg-accent" : "bg-gradient-to-br from-primary to-purple-600",
        )}
        data-testid={`avatar-${message.role}-${message.id}`}
      >
        {isUser ? (
          <User className="w-4 h-4 text-accent-foreground" />
        ) : (
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <rect
              x="2"
              y="4"
              width="20"
              height="13"
              rx="2"
              stroke="white"
              strokeWidth="1.5"
              fill="none"
            />
            <rect
              x="4"
              y="6"
              width="16"
              height="9"
              rx="1"
              fill="white"
              fillOpacity="0.15"
            />
            <path
              d="M7 20h10"
              stroke="white"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
            <path
              d="M9 17v3"
              stroke="white"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
            <path
              d="M15 17v3"
              stroke="white"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
          </svg>
        )}
      </div>

      <div
        className={cn(
          "flex flex-col gap-2 max-w-[75%]",
          isUser ? "items-end" : "items-start",
        )}
      >
        <span
          className="text-xs font-medium text-muted-foreground"
          data-testid={`text-sender-${message.id}`}
        >
          {isUser ? "You" : "Echo"}
        </span>

        <div
          className={cn(
            "rounded-lg px-4 py-3 text-sm leading-relaxed",
            isUser
              ? "bg-primary text-primary-foreground"
              : "bg-card border border-card-border",
          )}
          data-testid={`text-content-${message.id}`}
        >
          <div className="prose prose-sm dark:prose-invert max-w-none break-words [&>*:first-child]:mt-0 [&>*:last-child]:mb-0">
            <ReactMarkdown>{message.content}</ReactMarkdown>
          </div>
        </div>
      </div>
    </div>
  );

  if (!onDelete) {
    return messageContent;
  }

  return (
    <ContextMenu>
      <ContextMenuTrigger asChild>{messageContent}</ContextMenuTrigger>
      <ContextMenuContent>
        <ContextMenuItem
          onClick={() => onDelete(message.id)}
          className="text-destructive focus:text-destructive gap-2"
          data-testid={`menu-delete-${message.id}`}
        >
          <Trash2 className="w-4 h-4" />
          Delete message
        </ContextMenuItem>
      </ContextMenuContent>
    </ContextMenu>
  );
}

export function TypingIndicator() {
  return (
    <div
      className="message-appear flex gap-3 p-4"
      data-testid="container-typing-indicator"
    >
      <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-gradient-to-br from-primary to-purple-600 shrink-0">
        <svg
          className="animate-pulse"
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <rect
            x="2"
            y="4"
            width="20"
            height="13"
            rx="2"
            stroke="white"
            strokeWidth="1.5"
            fill="none"
          />
          <rect
            x="4"
            y="6"
            width="16"
            height="9"
            rx="1"
            fill="white"
            fillOpacity="0.15"
          />
          <path
            d="M7 20h10"
            stroke="white"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          <path
            d="M9 17v3"
            stroke="white"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          <path
            d="M15 17v3"
            stroke="white"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </svg>
      </div>
      <div className="flex flex-col gap-2">
        <span className="text-xs font-medium text-muted-foreground flex items-center gap-2">
          Echo
          <span className="text-primary/70 font-mono text-[10px]">
            thinking...
          </span>
        </span>
        <div className="flex items-center gap-2 rounded-lg px-4 py-3 bg-card border border-card-border">
          <div className="flex items-center gap-1">
            <div
              className="typing-dot w-2 h-2 rounded-full bg-primary"
              style={{ animationDelay: "0ms" }}
            />
            <div
              className="typing-dot w-2 h-2 rounded-full bg-primary"
              style={{ animationDelay: "150ms" }}
            />
            <div
              className="typing-dot w-2 h-2 rounded-full bg-primary"
              style={{ animationDelay: "300ms" }}
            />
          </div>
          <span className="text-xs text-muted-foreground font-mono ml-2">
            processing request
          </span>
        </div>
      </div>
    </div>
  );
}

export function LoadingSpinner({ size = "md" }: { size?: "sm" | "md" | "lg" }) {
  const sizeClasses = {
    sm: "w-4 h-4",
    md: "w-6 h-6",
    lg: "w-8 h-8",
  };

  return (
    <div
      className={cn("spinner", sizeClasses[size])}
      data-testid="spinner-loading"
    >
      <div className="spinner-ring" />
    </div>
  );
}
