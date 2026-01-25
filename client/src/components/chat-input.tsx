import { useState, useRef, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Send, Paperclip, X, FileText, Image as ImageIcon, Loader2 } from "lucide-react";
import type { Attachment } from "@shared/schema";
import { cn } from "@/lib/utils";

interface ChatInputProps {
  onSendMessage: (content: string, attachments?: Attachment[]) => void;
  isLoading?: boolean;
  placeholder?: string;
}

export function ChatInput({
  onSendMessage,
  isLoading = false,
  placeholder = "sudo make me productive...",
}: ChatInputProps) {
  const [message, setMessage] = useState("");
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [isDragOver, setIsDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const handleSend = useCallback(() => {
    if (message.trim() || attachments.length > 0) {
      onSendMessage(message.trim(), attachments.length > 0 ? attachments : undefined);
      setMessage("");
      setAttachments([]);
    }
  }, [message, attachments, onSendMessage]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleFileSelect = async (files: FileList | null) => {
    if (!files) return;

    const newAttachments: Attachment[] = [];

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const base64 = await fileToBase64(file);

      newAttachments.push({
        id: `${Date.now()}-${i}`,
        name: file.name,
        type: file.type,
        size: file.size,
        base64,
      });
    }

    setAttachments((prev) => [...prev, ...newAttachments]);
  };

  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = reject;
    });
  };

  const removeAttachment = (id: string) => {
    setAttachments((prev) => prev.filter((a) => a.id !== id));
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    handleFileSelect(e.dataTransfer.files);
  };

  const getAttachmentIcon = (type: string) => {
    if (type.startsWith("image/")) {
      return <ImageIcon className="w-3 h-3" />;
    }
    return <FileText className="w-3 h-3" />;
  };

  return (
    <div className="p-4 border-t border-border bg-background" data-testid="container-chat-input">
      <div
        className={cn(
          "relative rounded-lg border transition-colors",
          isDragOver
            ? "border-primary bg-primary/5"
            : "border-input bg-card"
        )}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        data-testid="container-input-area"
      >
        {attachments.length > 0 && (
          <div className="flex flex-wrap gap-2 p-3 border-b border-input" data-testid="container-input-attachments">
            {attachments.map((attachment) => (
              <Badge
                key={attachment.id}
                variant="secondary"
                className="gap-1 pr-1"
                data-testid={`badge-input-attachment-${attachment.id}`}
              >
                {getAttachmentIcon(attachment.type)}
                <span className="truncate max-w-[100px]">{attachment.name}</span>
                <Button
                  size="icon"
                  variant="ghost"
                  className="w-4 h-4 ml-1"
                  onClick={() => removeAttachment(attachment.id)}
                  data-testid={`button-remove-attachment-${attachment.id}`}
                >
                  <X className="w-3 h-3" />
                </Button>
              </Badge>
            ))}
          </div>
        )}

        <div className="flex items-end gap-2 p-2">
          <input
            ref={fileInputRef}
            type="file"
            multiple
            className="hidden"
            onChange={(e) => handleFileSelect(e.target.files)}
            accept="image/*,.pdf,.txt,.doc,.docx,.md"
            data-testid="input-file-hidden"
          />

          <Button
            size="icon"
            variant="ghost"
            onClick={() => fileInputRef.current?.click()}
            disabled={isLoading}
            data-testid="button-attach-file"
          >
            <Paperclip className="w-4 h-4" />
          </Button>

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
            disabled={isLoading || (!message.trim() && attachments.length === 0)}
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

        {isDragOver && (
          <div className="absolute inset-0 flex items-center justify-center bg-primary/10 rounded-lg border-2 border-dashed border-primary" data-testid="container-drag-overlay">
            <p className="text-sm font-medium text-primary" data-testid="text-drop-hint">
              Drop files here to attach
            </p>
          </div>
        )}
      </div>

      <p className="mt-2 text-xs text-center text-muted-foreground" data-testid="text-input-hint">
        Made with 💖 by Nitin
      </p>
    </div>
  );
}
