import { useState, useCallback, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Navbar } from "@/components/navbar";
import { ChatView } from "@/components/chat-view";
import { EmailGenerator } from "@/components/email-generator";
import type { Attachment, EmailResponse } from "@shared/schema";

interface SessionResponse {
  id: string;
  name: string;
  description: string | null;
  createdAt: string;
  updatedAt: string;
}

interface MessageResponse {
  id: string;
  sessionId: string;
  role: "user" | "assistant";
  content: string;
  attachments: Attachment[] | null;
  createdAt: string;
}

const DEFAULT_SESSION_ID = "default";

export default function Home() {
  const { toast } = useToast();
  const [isEmailMode, setIsEmailMode] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [sessionReady, setSessionReady] = useState(false);
  const [pendingMessage, setPendingMessage] = useState<MessageResponse | null>(
    null,
  );

  // Ensure default session exists
  const { data: session, isLoading: sessionLoading } =
    useQuery<SessionResponse>({
      queryKey: ["/api/sessions", DEFAULT_SESSION_ID],
    });

  // Create default session if it doesn't exist
  const createSessionMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/sessions", {
        id: DEFAULT_SESSION_ID,
        name: "Echo Chat",
        description:
          "Your personal work assistant - I remember everything we discuss",
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["/api/sessions", DEFAULT_SESSION_ID],
      });
      setSessionReady(true);
    },
  });

  // Initialize session
  useEffect(() => {
    if (!sessionLoading) {
      if (session) {
        setSessionReady(true);
      } else {
        createSessionMutation.mutate();
      }
    }
  }, [session, sessionLoading]);

  // Fetch messages for the default session
  const { data: messages = [], isLoading: messagesLoading } = useQuery<
    MessageResponse[]
  >({
    queryKey: ["/api/sessions", DEFAULT_SESSION_ID, "messages"],
    enabled: sessionReady,
  });

  // Send message mutation
  const sendMessageMutation = useMutation({
    mutationFn: async (data: {
      sessionId: string;
      content: string;
      attachments?: Attachment[];
    }) => {
      const response = await apiRequest("POST", "/api/chat", data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["/api/sessions", DEFAULT_SESSION_ID, "messages"],
      });
      setPendingMessage(null);
      setIsTyping(false);
    },
    onError: () => {
      setPendingMessage(null);
      setIsTyping(false);
      toast({
        title: "Failed to send message",
        description: "Please try again",
        variant: "destructive",
      });
    },
  });

  // Delete message mutation
  const deleteMessageMutation = useMutation({
    mutationFn: async (messageId: string) => {
      await apiRequest("DELETE", `/api/messages/${messageId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["/api/sessions", DEFAULT_SESSION_ID, "messages"],
      });
    },
    onError: () => {
      toast({
        title: "Failed to delete message",
        description: "Please try again",
        variant: "destructive",
      });
    },
  });

  // Generate email mutation
  const generateEmailMutation = useMutation({
    mutationFn: async (data: { context: string; type: string }) => {
      const response = await apiRequest("POST", "/api/email/generate", data);
      return response.json() as Promise<EmailResponse>;
    },
    onError: () => {
      toast({
        title: "Failed to generate email",
        description: "Please try again",
        variant: "destructive",
      });
    },
  });

  // Handlers
  const handleToggleEmailMode = useCallback(() => {
    setIsEmailMode((prev) => !prev);
  }, []);

  const handleCloseEmail = useCallback(() => {
    setIsEmailMode(false);
  }, []);

  const handleSendMessage = useCallback(
    (content: string, attachments?: Attachment[]) => {
      if (!sessionReady) return;

      // Create optimistic message to show immediately
      const optimisticMessage: MessageResponse = {
        id: `pending-${Date.now()}`,
        sessionId: DEFAULT_SESSION_ID,
        role: "user",
        content,
        attachments: attachments || null,
        createdAt: new Date().toISOString(),
      };
      setPendingMessage(optimisticMessage);
      setIsTyping(true);

      sendMessageMutation.mutate({
        sessionId: DEFAULT_SESSION_ID,
        content,
        attachments,
      });
    },
    [sessionReady, sendMessageMutation],
  );

  const handleGenerateEmail = useCallback(
    async (context: string, type: string): Promise<EmailResponse | null> => {
      try {
        const result = await generateEmailMutation.mutateAsync({
          context,
          type,
        });
        return result;
      } catch {
        return null;
      }
    },
    [generateEmailMutation],
  );

  const handleDeleteMessage = useCallback(
    (messageId: string) => {
      deleteMessageMutation.mutate(messageId);
    },
    [deleteMessageMutation],
  );

  // Clear all data mutation (complete reset)
  const clearChatMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("DELETE", "/api/clear-all");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["/api/sessions"],
      });
      queryClient.invalidateQueries({
        queryKey: ["/api/sessions", DEFAULT_SESSION_ID],
      });
      queryClient.invalidateQueries({
        queryKey: ["/api/sessions", DEFAULT_SESSION_ID, "messages"],
      });
      setSessionReady(false);
      toast({
        title: "All data cleared",
        description: "Chat history and memory have been deleted",
      });
    },
    onError: () => {
      toast({
        title: "Failed to clear data",
        description: "Please try again",
        variant: "destructive",
      });
    },
  });

  const handleClearChat = useCallback(() => {
    clearChatMutation.mutate();
  }, [clearChatMutation]);

  const isLoading = sessionLoading || !sessionReady;

  return (
    <div className="flex flex-col h-screen w-full" data-testid="container-main">
      <Navbar
        isEmailMode={isEmailMode}
        onToggleEmailMode={handleToggleEmailMode}
        onClearChat={handleClearChat}
        onLock={() => {
          // Clear both session and JWT token (proper logout)
          sessionStorage.removeItem("echo_authenticated");
          localStorage.removeItem("echo_jwt_token");
          window.location.reload();
        }}
      />
      <main className="flex-1 overflow-hidden" data-testid="content-main">
        {isEmailMode ? (
          <EmailGenerator
            onGenerate={handleGenerateEmail}
            isLoading={generateEmailMutation.isPending}
            onClose={handleCloseEmail}
          />
        ) : (
          <ChatView
            messages={pendingMessage ? [...messages, pendingMessage] : messages}
            isLoading={isLoading || messagesLoading}
            isTyping={isTyping}
            onSendMessage={handleSendMessage}
            onDeleteMessage={handleDeleteMessage}
          />
        )}
      </main>
    </div>
  );
}
