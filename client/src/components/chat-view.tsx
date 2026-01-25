import { useRef, useEffect } from "react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { ChatMessage, TypingIndicator } from "./chat-message";
import { ChatInput } from "./chat-input";
import { Laptop, Brain } from "lucide-react";
import type { Attachment } from "@shared/schema";

interface MessageResponse {
  id: string;
  sessionId: string;
  role: "user" | "assistant";
  content: string;
  attachments: Attachment[] | null;
  createdAt: string;
}

interface ChatViewProps {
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
        <Laptop className="w-8 h-8 text-primary" />
      </div>
      <h2 className="text-xl font-semibold mb-2" data-testid="text-welcome-title">Welcome to WorkMate</h2>
      <p className="text-muted-foreground max-w-md mb-8" data-testid="text-welcome-description">
        I'm your personal work assistant with persistent memory. Share what you're working on,
        and I'll remember our conversations to provide better, contextual guidance over time.
      </p>
      <div className="grid gap-3 max-w-lg w-full" data-testid="container-tips">
        <div className="flex items-start gap-3 p-4 rounded-lg bg-card border border-card-border text-left">
          <Brain className="w-5 h-5 text-primary shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-medium">I remember everything</p>
            <p className="text-xs text-muted-foreground mt-1">
              Share your projects, team members, deadlines - I'll recall them in future conversations
            </p>
          </div>
        </div>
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

export function ChatView({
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

  return (
    <div className="flex flex-col h-full" data-testid="container-chat">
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
