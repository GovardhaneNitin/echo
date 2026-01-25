import { useRef, useEffect } from "react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { ChatMessage, TypingIndicator } from "./chat-message";
import { ChatInput } from "./chat-input";
import { Terminal, MessageSquare } from "lucide-react";
import type { Attachment } from "@shared/schema";

interface MessageResponse {
  id: string;
  sessionId: string;
  role: "user" | "assistant";
  content: string;
  attachments: Attachment[] | null;
  createdAt: string;
}

interface SessionResponse {
  id: string;
  name: string;
  description: string | null;
  createdAt: string;
  updatedAt: string;
}

interface ChatViewProps {
  session: SessionResponse | null;
  messages: MessageResponse[];
  isLoading: boolean;
  isTyping: boolean;
  onSendMessage: (content: string, attachments?: Attachment[]) => void;
}

function MessageSkeleton() {
  return (
    <div className="flex gap-3 p-4" data-testid="skeleton-message">
      <Skeleton className="w-8 h-8 rounded-md shrink-0" />
      <div className="flex flex-col gap-2 flex-1">
        <div className="flex items-center gap-2">
          <Skeleton className="w-16 h-3" />
          <Skeleton className="w-10 h-3" />
        </div>
        <Skeleton className="w-3/4 h-16 rounded-lg" />
      </div>
    </div>
  );
}

function LoadingState() {
  return (
    <div className="flex flex-col" data-testid="container-loading-messages">
      <MessageSkeleton />
      <div className="flex gap-3 p-4 flex-row-reverse">
        <Skeleton className="w-8 h-8 rounded-md shrink-0" />
        <div className="flex flex-col gap-2 items-end">
          <div className="flex items-center gap-2">
            <Skeleton className="w-10 h-3" />
            <Skeleton className="w-8 h-3" />
          </div>
          <Skeleton className="w-48 h-10 rounded-lg" />
        </div>
      </div>
      <MessageSkeleton />
    </div>
  );
}

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center h-full p-8 text-center" data-testid="container-empty-state">
      <div className="flex items-center justify-center w-16 h-16 mb-6 rounded-lg bg-primary/10 glow-primary">
        <Terminal className="w-8 h-8 text-primary" />
      </div>
      <h2 className="text-xl font-semibold mb-2" data-testid="text-welcome-title">Welcome to WorkMate</h2>
      <p className="text-muted-foreground max-w-md mb-8" data-testid="text-welcome-description">
        I'm your personal work assistant. Share what you're working on, what's blocking you,
        or any situation you need help with. I'll provide honest, practical guidance.
      </p>
      <div className="grid gap-3 max-w-lg w-full" data-testid="container-tips">
        <div className="flex items-start gap-3 p-4 rounded-lg bg-card border border-card-border text-left">
          <div className="text-primary text-lg">{">"}</div>
          <div>
            <p className="text-sm font-medium">Share your work context</p>
            <p className="text-xs text-muted-foreground mt-1">
              Tell me about your current tasks, blockers, or decisions you need to make
            </p>
          </div>
        </div>
        <div className="flex items-start gap-3 p-4 rounded-lg bg-card border border-card-border text-left">
          <div className="text-primary text-lg">{">"}</div>
          <div>
            <p className="text-sm font-medium">Attach files for context</p>
            <p className="text-xs text-muted-foreground mt-1">
              Share screenshots, documents, or any files that help explain your situation
            </p>
          </div>
        </div>
        <div className="flex items-start gap-3 p-4 rounded-lg bg-card border border-card-border text-left">
          <div className="text-primary text-lg">{">"}</div>
          <div>
            <p className="text-sm font-medium">Get actionable guidance</p>
            <p className="text-xs text-muted-foreground mt-1">
              I'll help you decide what to do next and how to communicate professionally
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

function NoSessionSelected() {
  return (
    <div className="flex flex-col items-center justify-center h-full p-8 text-center" data-testid="container-no-session">
      <div className="flex items-center justify-center w-16 h-16 mb-6 rounded-lg bg-accent">
        <MessageSquare className="w-8 h-8 text-muted-foreground" />
      </div>
      <h2 className="text-xl font-semibold mb-2" data-testid="text-no-session-title">No Session Selected</h2>
      <p className="text-muted-foreground max-w-md" data-testid="text-no-session-description">
        Select a session from the sidebar or create a new one to start chatting with WorkMate.
      </p>
    </div>
  );
}

export function ChatView({
  session,
  messages,
  isLoading,
  isTyping,
  onSendMessage,
}: ChatViewProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isTyping]);

  if (!session) {
    return <NoSessionSelected />;
  }

  return (
    <div className="flex flex-col h-full" data-testid="container-chat">
      <div className="flex items-center gap-3 p-4 border-b border-border bg-background/50 backdrop-blur-sm" data-testid="header-session">
        <MessageSquare className="w-5 h-5 text-primary" />
        <div className="flex flex-col min-w-0">
          <h1 className="font-semibold truncate" data-testid="text-session-name">
            {session.name}
          </h1>
          {session.description && (
            <p className="text-xs text-muted-foreground truncate" data-testid="text-session-description">
              {session.description}
            </p>
          )}
        </div>
      </div>

      <ScrollArea className="flex-1" ref={scrollRef} data-testid="container-messages">
        {isLoading ? (
          <LoadingState />
        ) : messages.length === 0 ? (
          <EmptyState />
        ) : (
          <div className="flex flex-col">
            {messages.map((message) => (
              <ChatMessage key={message.id} message={message} />
            ))}
            {isTyping && <TypingIndicator />}
            <div ref={messagesEndRef} />
          </div>
        )}
      </ScrollArea>

      <ChatInput onSendMessage={onSendMessage} isLoading={isLoading || isTyping} />
    </div>
  );
}
