import { useState, useRef, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Send, Loader2 } from "lucide-react";

interface ChatInputProps {
  onSendMessage: (content: string) => void;
  isLoading?: boolean;
  placeholder?: string;
}

export function ChatInput({
  onSendMessage,
  isLoading = false,
  placeholder = "sudo make me productive...",
}: ChatInputProps) {
  const [message, setMessage] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const handleSend = useCallback(() => {
    if (message.trim()) {
      onSendMessage(message.trim());
      setMessage("");
    }
  }, [message, onSendMessage]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div
      className="p-4 pb-4 border-t border-border bg-background safe-bottom"
      data-testid="container-chat-input"
    >
      <div
        className="relative rounded-lg border border-input bg-card"
        data-testid="container-input-area"
      >
        <div className="flex items-end gap-2 p-2">
          <Textarea
            ref={textareaRef}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            disabled={isLoading}
            className="min-h-[44px] max-h-[200px] resize-none border-0 bg-transparent focus-visible:ring-0 text-sm"
            rows={1}
            data-testid="input-chat-message"
          />

          <Button
            size="icon"
            onClick={handleSend}
            disabled={isLoading || !message.trim()}
            className="shrink-0"
            data-testid="button-send-message"
          >
            {isLoading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}
          </Button>
        </div>
      </div>

      <p
        className="mt-2 text-xs text-center text-muted-foreground"
        data-testid="text-input-hint"
      >
        Made with 💖 by Nitin
      </p>
    </div>
  );
}
