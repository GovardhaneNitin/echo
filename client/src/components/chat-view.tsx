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
    <div
      className="flex flex-col items-center justify-center h-full p-8 text-center"
      data-testid="container-empty-state"
    >
      <div className="flex items-center justify-center w-16 h-16 mb-6 rounded-full bg-gradient-to-br from-violet-500 via-purple-500 to-indigo-600 shadow-xl shadow-purple-500/50">
        <svg
          width="36"
          height="36"
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* Laptop screen */}
          <rect
            x="3"
            y="4"
            width="18"
            height="12"
            rx="2"
            stroke="white"
            strokeWidth="1.5"
            fill="none"
          />
          {/* Code lines on screen */}
          <path
            d="M6 7h5"
            stroke="white"
            strokeWidth="1"
            strokeLinecap="round"
            strokeOpacity="0.8"
          />
          <path
            d="M6 10h7"
            stroke="white"
            strokeWidth="1"
            strokeLinecap="round"
            strokeOpacity="0.6"
          />
          <path
            d="M6 13h4"
            stroke="white"
            strokeWidth="1"
            strokeLinecap="round"
            strokeOpacity="0.8"
          />
          {/* Cursor blink */}
          <rect
            x="11"
            y="12"
            width="1.5"
            height="2"
            rx="0.5"
            fill="white"
            fillOpacity="0.9"
          >
            <animate
              attributeName="opacity"
              values="1;0;1"
              dur="1s"
              repeatCount="indefinite"
            />
          </rect>
          {/* Laptop base */}
          <path
            d="M2 16.5C2 16.2239 2.22386 16 2.5 16H21.5C21.7761 16 22 16.2239 22 16.5V17C22 17.5523 21.5523 18 21 18H3C2.44772 18 2 17.5523 2 17V16.5Z"
            fill="white"
            fillOpacity="0.9"
          />
          {/* Touchpad */}
          <rect
            x="10"
            y="16.5"
            width="4"
            height="1"
            rx="0.5"
            fill="white"
            fillOpacity="0.3"
          />
        </svg>
      </div>
      <h2
        className="text-2xl font-bold mb-2 bg-gradient-to-r from-primary to-purple-400 bg-clip-text text-transparent"
        data-testid="text-welcome-title"
      >
        Hey Nitin!
      </h2>
      <p
        className="text-muted-foreground max-w-md font-mono text-sm"
        data-testid="text-welcome-description"
      >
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
      <ScrollArea
        className="flex-1"
        ref={scrollRef}
        data-testid="container-messages"
      >
        {isLoading ? (
          <LoadingState />
        ) : messages.length === 0 ? (
          <EmptyState />
        ) : (
          <div className="flex flex-col">
            {messages.map((message) => (
              <ChatMessage
                key={message.id}
                message={message}
                onDelete={onDeleteMessage}
              />
            ))}
            {isTyping && <TypingIndicator />}
            <div ref={messagesEndRef} />
          </div>
        )}
      </ScrollArea>

      <ChatInput
        onSendMessage={onSendMessage}
        isLoading={isLoading || isTyping}
      />
    </div>
  );
}
