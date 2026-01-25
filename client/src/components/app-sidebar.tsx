import { useState } from "react";
import {
  Sidebar,
  SidebarContent,
  SidebarHeader,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
} from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import {
  MessageSquare,
  Plus,
  Mail,
  Terminal,
  Trash2,
  Edit3,
  MoreVertical,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";

interface SessionResponse {
  id: string;
  name: string;
  description: string | null;
  createdAt: string;
  updatedAt: string;
}

interface AppSidebarProps {
  sessions: SessionResponse[];
  activeSessionId: string | null;
  onSelectSession: (sessionId: string) => void;
  onCreateSession: (name: string, description?: string) => void;
  onDeleteSession: (sessionId: string) => void;
  onRenameSession: (sessionId: string, name: string) => void;
  onNavigateToEmail: () => void;
  isEmailMode: boolean;
  isLoading?: boolean;
}

function SessionSkeleton() {
  return (
    <div className="flex items-center gap-2 px-2 py-2" data-testid="skeleton-session">
      <Skeleton className="w-4 h-4 rounded" />
      <Skeleton className="flex-1 h-4" />
    </div>
  );
}

export function AppSidebar({
  sessions,
  activeSessionId,
  onSelectSession,
  onCreateSession,
  onDeleteSession,
  onRenameSession,
  onNavigateToEmail,
  isEmailMode,
  isLoading = false,
}: AppSidebarProps) {
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isRenameDialogOpen, setIsRenameDialogOpen] = useState(false);
  const [newSessionName, setNewSessionName] = useState("");
  const [newSessionDescription, setNewSessionDescription] = useState("");
  const [sessionToRename, setSessionToRename] = useState<SessionResponse | null>(null);
  const [renameValue, setRenameValue] = useState("");

  const handleCreateSession = () => {
    if (newSessionName.trim()) {
      onCreateSession(newSessionName.trim(), newSessionDescription.trim() || undefined);
      setNewSessionName("");
      setNewSessionDescription("");
      setIsCreateDialogOpen(false);
    }
  };

  const handleRenameSession = () => {
    if (sessionToRename && renameValue.trim()) {
      onRenameSession(sessionToRename.id, renameValue.trim());
      setSessionToRename(null);
      setRenameValue("");
      setIsRenameDialogOpen(false);
    }
  };

  const openRenameDialog = (session: SessionResponse) => {
    setSessionToRename(session);
    setRenameValue(session.name);
    setIsRenameDialogOpen(true);
  };

  return (
    <>
      <Sidebar data-testid="sidebar-main">
        <SidebarHeader className="p-4 border-b border-sidebar-border" data-testid="header-sidebar">
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center w-10 h-10 rounded-md bg-primary/10 glow-primary">
              <Terminal className="w-5 h-5 text-primary" />
            </div>
            <div className="flex flex-col">
              <span className="text-lg font-semibold tracking-tight text-sidebar-foreground" data-testid="text-app-name">
                WorkMate
              </span>
              <span className="text-xs text-muted-foreground" data-testid="text-app-tagline">
                // your work assistant
              </span>
            </div>
          </div>
        </SidebarHeader>

        <SidebarContent>
          <ScrollArea className="flex-1">
            <SidebarGroup>
              <SidebarGroupLabel className="flex items-center justify-between px-4 py-2">
                <span className="text-xs uppercase tracking-wider text-muted-foreground" data-testid="text-sessions-label">
                  Sessions
                </span>
                <Button
                  size="icon"
                  variant="ghost"
                  className="w-6 h-6"
                  onClick={() => setIsCreateDialogOpen(true)}
                  data-testid="button-new-session"
                >
                  <Plus className="w-4 h-4" />
                </Button>
              </SidebarGroupLabel>
              <SidebarGroupContent data-testid="container-sessions-list">
                <SidebarMenu>
                  {isLoading ? (
                    <div className="space-y-2" data-testid="container-loading-sessions">
                      <SessionSkeleton />
                      <SessionSkeleton />
                      <SessionSkeleton />
                    </div>
                  ) : sessions.length === 0 ? (
                    <div className="px-4 py-8 text-center" data-testid="container-empty-sessions">
                      <MessageSquare className="w-8 h-8 mx-auto mb-2 text-muted-foreground/50" />
                      <p className="text-sm text-muted-foreground" data-testid="text-no-sessions">
                        No sessions yet
                      </p>
                      <p className="text-xs text-muted-foreground/70 mt-1">
                        Create one to get started
                      </p>
                    </div>
                  ) : (
                    sessions.map((session) => (
                      <SidebarMenuItem key={session.id} data-testid={`item-session-${session.id}`}>
                        <SidebarMenuButton
                          isActive={activeSessionId === session.id && !isEmailMode}
                          onClick={() => onSelectSession(session.id)}
                          className="group justify-between"
                          data-testid={`button-session-${session.id}`}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <MessageSquare className="w-4 h-4 shrink-0 text-muted-foreground" />
                            <span className="truncate" data-testid={`text-session-name-${session.id}`}>{session.name}</span>
                          </div>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button
                                size="icon"
                                variant="ghost"
                                className="w-6 h-6 opacity-0 group-hover:opacity-100 transition-opacity shrink-0"
                                onClick={(e) => e.stopPropagation()}
                                data-testid={`button-session-menu-${session.id}`}
                              >
                                <MoreVertical className="w-3 h-3" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" data-testid={`menu-session-${session.id}`}>
                              <DropdownMenuItem
                                onClick={(e) => {
                                  e.stopPropagation();
                                  openRenameDialog(session);
                                }}
                                data-testid={`button-rename-session-${session.id}`}
                              >
                                <Edit3 className="w-4 h-4 mr-2" />
                                Rename
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onDeleteSession(session.id);
                                }}
                                className="text-destructive"
                                data-testid={`button-delete-session-${session.id}`}
                              >
                                <Trash2 className="w-4 h-4 mr-2" />
                                Delete
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    ))
                  )}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>

            <SidebarGroup className="mt-4">
              <SidebarGroupLabel className="px-4 py-2 text-xs uppercase tracking-wider text-muted-foreground" data-testid="text-tools-label">
                Tools
              </SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  <SidebarMenuItem data-testid="item-email-generator">
                    <SidebarMenuButton
                      isActive={isEmailMode}
                      onClick={onNavigateToEmail}
                      data-testid="button-email-generator"
                    >
                      <Mail className="w-4 h-4 text-muted-foreground" />
                      <span>Daily Report Email</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          </ScrollArea>
        </SidebarContent>

        <SidebarFooter className="p-4 border-t border-sidebar-border" data-testid="footer-sidebar">
          <div className="flex items-center gap-2 px-2 py-1 rounded-md bg-sidebar-accent/50" data-testid="status-connection">
            <div className="w-2 h-2 rounded-full bg-primary animate-pulse" />
            <span className="text-xs text-muted-foreground" data-testid="text-connection-status">
              Gemini connected
            </span>
          </div>
        </SidebarFooter>
      </Sidebar>

      {/* Create Session Dialog */}
      <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
        <DialogContent data-testid="dialog-create-session">
          <DialogHeader>
            <DialogTitle data-testid="text-dialog-title">Create New Session</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="session-name" data-testid="label-session-name">Session Name</Label>
              <Input
                id="session-name"
                placeholder="e.g., Project Alpha, Daily Tasks..."
                value={newSessionName}
                onChange={(e) => setNewSessionName(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleCreateSession()}
                data-testid="input-session-name"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="session-description" data-testid="label-session-description">Description (optional)</Label>
              <Textarea
                id="session-description"
                placeholder="What is this session for?"
                value={newSessionDescription}
                onChange={(e) => setNewSessionDescription(e.target.value)}
                className="resize-none"
                data-testid="input-session-description"
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setIsCreateDialogOpen(false)}
              data-testid="button-cancel-create"
            >
              Cancel
            </Button>
            <Button
              onClick={handleCreateSession}
              disabled={!newSessionName.trim()}
              data-testid="button-confirm-create"
            >
              Create Session
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Rename Session Dialog */}
      <Dialog open={isRenameDialogOpen} onOpenChange={setIsRenameDialogOpen}>
        <DialogContent data-testid="dialog-rename-session">
          <DialogHeader>
            <DialogTitle data-testid="text-rename-title">Rename Session</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="rename-session" data-testid="label-rename-session">New Name</Label>
              <Input
                id="rename-session"
                value={renameValue}
                onChange={(e) => setRenameValue(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleRenameSession()}
                data-testid="input-rename-session"
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setIsRenameDialogOpen(false)}
              data-testid="button-cancel-rename"
            >
              Cancel
            </Button>
            <Button
              onClick={handleRenameSession}
              disabled={!renameValue.trim()}
              data-testid="button-confirm-rename"
            >
              Rename
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
