import { useRef, useEffect } from "react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { ChatMessage, TypingIndicator } from "./chat-message";
import { ChatInput } from "./chat-input";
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
  onDeleteMessage?: (id: string) => void;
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
      <div className="flex items-center justify-center w-16 h-16 mb-6 rounded-xl bg-gradient-to-br from-primary via-purple-500 to-purple-700 shadow-xl shadow-primary/30">
        <svg width="32" height="32" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect x="2" y="4" width="20" height="13" rx="2" stroke="white" strokeWidth="1.5" fill="none"/>
          <rect x="4" y="6" width="16" height="9" rx="1" fill="white" fillOpacity="0.15"/>
          <path d="M7 20h10" stroke="white" strokeWidth="1.5" strokeLinecap="round"/>
          <path d="M9 17v3" stroke="white" strokeWidth="1.5" strokeLinecap="round"/>
          <path d="M15 17v3" stroke="white" strokeWidth="1.5" strokeLinecap="round"/>
        </svg>
      </div>
      <h2 className="text-2xl font-bold mb-2 bg-gradient-to-r from-primary to-purple-400 bg-clip-text text-transparent" data-testid="text-welcome-title">Hey Nitin!</h2>
      <p className="text-muted-foreground max-w-md font-mono text-sm" data-testid="text-welcome-description">
        // TODO: Stop procrastinating and ship something 🚀
      </p>
    </div>
  );
}

export function ChatView({
  messages,
  isLoading,
  isTyping,
  onSendMessage,
  onDeleteMessage,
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
              <ChatMessage key={message.id} message={message} onDelete={onDeleteMessage} />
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
