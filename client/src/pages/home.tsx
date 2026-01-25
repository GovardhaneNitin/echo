import { useState, useCallback } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { SidebarProvider, SidebarTrigger, SidebarInset } from "@/components/ui/sidebar";
import { Skeleton } from "@/components/ui/skeleton";
import { AppSidebar } from "@/components/app-sidebar";
import { ChatView } from "@/components/chat-view";
import { EmailGenerator } from "@/components/email-generator";
import { ThemeToggle } from "@/components/theme-toggle";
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

export default function Home() {
  const { toast } = useToast();
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [isEmailMode, setIsEmailMode] = useState(false);
  const [isTyping, setIsTyping] = useState(false);

  // Fetch sessions
  const { data: sessions = [], isLoading: sessionsLoading } = useQuery<SessionResponse[]>({
    queryKey: ["/api/sessions"],
  });

  // Fetch messages for active session
  const { data: messages = [], isLoading: messagesLoading } = useQuery<MessageResponse[]>({
    queryKey: ["/api/sessions", activeSessionId, "messages"],
    enabled: !!activeSessionId,
  });

  // Get active session
  const activeSession = sessions.find((s) => s.id === activeSessionId) || null;

  // Create session mutation
  const createSessionMutation = useMutation({
    mutationFn: async (data: { name: string; description?: string }) => {
      const response = await apiRequest("POST", "/api/sessions", data);
      return response.json();
    },
    onSuccess: (newSession: SessionResponse) => {
      queryClient.invalidateQueries({ queryKey: ["/api/sessions"] });
      setActiveSessionId(newSession.id);
      setIsEmailMode(false);
      toast({
        title: "Session created",
        description: `"${newSession.name}" is ready to use`,
      });
    },
    onError: () => {
      toast({
        title: "Failed to create session",
        variant: "destructive",
      });
    },
  });

  // Delete session mutation
  const deleteSessionMutation = useMutation({
    mutationFn: async (sessionId: string) => {
      await apiRequest("DELETE", `/api/sessions/${sessionId}`);
      return sessionId;
    },
    onSuccess: (deletedId) => {
      queryClient.invalidateQueries({ queryKey: ["/api/sessions"] });
      if (activeSessionId === deletedId) {
        setActiveSessionId(null);
      }
      toast({
        title: "Session deleted",
      });
    },
    onError: () => {
      toast({
        title: "Failed to delete session",
        variant: "destructive",
      });
    },
  });

  // Rename session mutation
  const renameSessionMutation = useMutation({
    mutationFn: async ({ sessionId, name }: { sessionId: string; name: string }) => {
      const response = await apiRequest("PATCH", `/api/sessions/${sessionId}`, { name });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/sessions"] });
      toast({
        title: "Session renamed",
      });
    },
    onError: () => {
      toast({
        title: "Failed to rename session",
        variant: "destructive",
      });
    },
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
        queryKey: ["/api/sessions", activeSessionId, "messages"],
      });
      setIsTyping(false);
    },
    onError: () => {
      setIsTyping(false);
      toast({
        title: "Failed to send message",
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
  const handleSelectSession = useCallback((sessionId: string) => {
    setActiveSessionId(sessionId);
    setIsEmailMode(false);
  }, []);

  const handleCreateSession = useCallback(
    (name: string, description?: string) => {
      createSessionMutation.mutate({ name, description });
    },
    [createSessionMutation]
  );

  const handleDeleteSession = useCallback(
    (sessionId: string) => {
      deleteSessionMutation.mutate(sessionId);
    },
    [deleteSessionMutation]
  );

  const handleRenameSession = useCallback(
    (sessionId: string, name: string) => {
      renameSessionMutation.mutate({ sessionId, name });
    },
    [renameSessionMutation]
  );

  const handleNavigateToEmail = useCallback(() => {
    setIsEmailMode(true);
    setActiveSessionId(null);
  }, []);

  const handleCloseEmail = useCallback(() => {
    setIsEmailMode(false);
  }, []);

  const handleSendMessage = useCallback(
    (content: string, attachments?: Attachment[]) => {
      if (!activeSessionId) return;
      setIsTyping(true);
      sendMessageMutation.mutate({
        sessionId: activeSessionId,
        content,
        attachments,
      });
    },
    [activeSessionId, sendMessageMutation]
  );

  const handleGenerateEmail = useCallback(
    async (context: string, type: string): Promise<EmailResponse | null> => {
      try {
        const result = await generateEmailMutation.mutateAsync({ context, type });
        return result;
      } catch {
        return null;
      }
    },
    [generateEmailMutation]
  );

  // Sidebar style
  const sidebarStyle = {
    "--sidebar-width": "280px",
    "--sidebar-width-icon": "3rem",
  };

  return (
    <SidebarProvider style={sidebarStyle as React.CSSProperties}>
      <div className="flex h-screen w-full" data-testid="container-main">
        <AppSidebar
          sessions={sessions}
          activeSessionId={activeSessionId}
          onSelectSession={handleSelectSession}
          onCreateSession={handleCreateSession}
          onDeleteSession={handleDeleteSession}
          onRenameSession={handleRenameSession}
          onNavigateToEmail={handleNavigateToEmail}
          isEmailMode={isEmailMode}
          isLoading={sessionsLoading}
        />
        <SidebarInset className="flex flex-col flex-1 overflow-hidden">
          <header className="flex items-center justify-between gap-2 p-2 border-b border-border shrink-0" data-testid="header-main">
            <SidebarTrigger data-testid="button-sidebar-toggle" />
            <ThemeToggle />
          </header>
          <main className="flex-1 overflow-hidden" data-testid="content-main">
            {isEmailMode ? (
              <EmailGenerator
                onGenerate={handleGenerateEmail}
                isLoading={generateEmailMutation.isPending}
                onClose={handleCloseEmail}
              />
            ) : (
              <ChatView
                session={activeSession}
                messages={messages}
                isLoading={messagesLoading}
                isTyping={isTyping}
                onSendMessage={handleSendMessage}
              />
            )}
          </main>
        </SidebarInset>
      </div>
    </SidebarProvider>
  );
}
