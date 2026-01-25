import { useRef, useEffect } from "react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { ChatMessage, TypingIndicator } from "./chat-message";
import { ChatInput } from "./chat-input";
import { Laptop } from "lucide-react";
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
      <div className="flex items-center justify-center w-16 h-16 mb-6 rounded-xl bg-gradient-to-br from-primary via-primary/80 to-purple-600 shadow-xl shadow-primary/30">
        <Laptop className="w-8 h-8 text-white" />
      </div>
      <h2 className="text-2xl font-bold mb-2 bg-gradient-to-r from-primary to-purple-400 bg-clip-text text-transparent" data-testid="text-welcome-title">Hey Nitin!</h2>
      <p className="text-muted-foreground max-w-md" data-testid="text-welcome-description">
        Ready to crush some work today? Tell me what's on your plate.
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
