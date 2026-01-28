import { useState, useRef, useEffect } from "react";
import { Settings, Trash2, Lock, Brain, Eye, EyeOff, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { MemoryEditor } from "./memory-editor";

interface SettingsDialogProps {
  onClearChat: () => void;
  onResetMemory?: () => void;
  isLocked?: boolean;
}

type ClearMode = "chat" | "memory" | null;
type SettingsView = "locked" | "unlocked";

export function SettingsDialog({ onClearChat, onResetMemory, isLocked }: SettingsDialogProps) {
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<SettingsView>("locked");
  const [clearMode, setClearMode] = useState<ClearMode>(null);
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState(false);
  const [shake, setShake] = useState(false);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  // Close settings when app is locked
  useEffect(() => {
    if (isLocked && open) {
      handleClose();
    }
  }, [isLocked]);

  // Focus password input when dialog opens
  useEffect(() => {
    if (open && view === "locked") {
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [open, view]);

  useEffect(() => {
    if (clearMode) {
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [clearMode]);

  const resetState = () => {
    setView("locked");
    setClearMode(null);
    setPassword("");
    setError(false);
    setShake(false);
    setShowPassword(false);
  };

  const handleClose = () => {
    setOpen(false);
    resetState();
  };

  const verifyPassword = async (): Promise<boolean> => {
    if (!password.trim()) return false;

    setLoading(true);
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });

      if (response.ok) {
        return true;
      } else {
        throw new Error("Invalid password");
      }
    } catch (err) {
      setError(true);
      setShake(true);
      setTimeout(() => {
        setShake(false);
        setPassword("");
        inputRef.current?.focus();
      }, 500);
      return false;
    } finally {
      setLoading(false);
    }
  };

  const handleUnlockSettings = async () => {
    const valid = await verifyPassword();
    if (valid) {
      setView("unlocked");
      setPassword("");
      setError(false);
    }
  };

  const verifyAndClear = async () => {
    const valid = await verifyPassword();
    if (valid) {
      if (clearMode === "chat") {
        onClearChat();
      } else if (clearMode === "memory" && onResetMemory) {
        onResetMemory();
      }
      handleClose();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      if (view === "locked") {
        handleUnlockSettings();
      } else if (clearMode) {
        verifyAndClear();
      }
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(isOpen) => {
        setOpen(isOpen);
        if (!isOpen) resetState();
      }}
    >
      <DialogTrigger asChild>
        <Button variant="ghost" size="icon" data-testid="button-settings">
          <Settings className="w-4 h-4" />
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md" data-testid="dialog-settings">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {view === "locked" ? <Lock className="w-5 h-5" /> : <Settings className="w-5 h-5" />}
            {view === "locked" ? "Unlock Settings" : "Settings"}
          </DialogTitle>
          <DialogDescription>
            {view === "locked" 
              ? "Enter password to access settings" 
              : "Manage your Echo preferences"}
          </DialogDescription>
        </DialogHeader>

        {/* Locked View - Password Required */}
        {view === "locked" && (
          <div className="flex flex-col items-center gap-4 py-4">
            <div className="p-4 rounded-full bg-muted">
              <Lock className="w-8 h-8 text-muted-foreground" />
            </div>
            
            <div
              className={`relative w-full ${shake ? "animate-shake" : ""}`}
            >
              <Input
                ref={inputRef}
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setError(false);
                }}
                onKeyDown={handleKeyDown}
                placeholder="Enter password"
                className={`h-12 text-center font-mono pr-10 ${
                  error ? "border-destructive focus-visible:ring-destructive" : ""
                }`}
                disabled={loading}
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="absolute right-1 top-1/2 -translate-y-1/2 h-8 w-8"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </Button>
            </div>

            {error && (
              <p className="text-destructive text-sm">Incorrect password</p>
            )}

            <div className="flex gap-2 w-full">
              <Button
                variant="ghost"
                className="flex-1"
                onClick={handleClose}
              >
                Cancel
              </Button>
              <Button
                className="flex-1"
                onClick={handleUnlockSettings}
                disabled={loading || !password.trim()}
              >
                {loading ? "Verifying..." : "Unlock"}
              </Button>
            </div>
          </div>
        )}

        {/* Unlocked View - Settings Content */}
        {view === "unlocked" && (
          <div className="flex flex-col gap-4 py-4">
            {/* Memory Editor Section */}
            <div className="flex items-center justify-between p-3 rounded-lg border bg-muted/30">
              <div className="flex items-center gap-3">
                <Brain className="w-5 h-5 text-primary" />
                <div>
                  <p className="font-medium text-sm">Edit Memory</p>
                  <p className="text-xs text-muted-foreground">
                    View and edit what Echo remembers
                  </p>
                </div>
              </div>
              <MemoryEditor />
            </div>

            <Separator />

            {/* Clear/Reset Section */}
            {!clearMode ? (
              <div className="flex flex-col gap-2">
                <Button
                  variant="outline"
                  className="w-full gap-2 border-destructive/50 text-destructive hover:bg-destructive/10"
                  onClick={() => setClearMode("chat")}
                  data-testid="button-clear-chat"
                >
                  <Trash2 className="w-4 h-4" />
                  Clear Chat History
                </Button>
                <p className="text-xs text-muted-foreground text-center">
                  Clears messages & logs. Echo keeps your memory.
                </p>
                
                <Separator className="my-2" />
                
                <Button
                  variant="destructive"
                  className="w-full gap-2"
                  onClick={() => setClearMode("memory")}
                  data-testid="button-reset-memory"
                >
                  <AlertTriangle className="w-4 h-4" />
                  Reset All Memory
                </Button>
                <p className="text-xs text-muted-foreground text-center">
                  Complete factory reset. Echo forgets everything.
                </p>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-4 p-4 rounded-lg bg-destructive/10 border border-destructive/20">
                <div className="text-center">
                  <p className="font-medium text-destructive mb-1">
                    {clearMode === "chat" ? "Clear Chat History" : "⚠️ Complete Memory Reset"}
                  </p>
                  <p className="text-sm text-muted-foreground flex items-center justify-center gap-2">
                    <Lock className="w-3 h-3" />
                    {clearMode === "chat" 
                      ? "Enter password to clear chat history"
                      : "Enter password to reset ALL memory"}
                  </p>
                  {clearMode === "memory" && (
                    <p className="text-xs text-destructive mt-2">
                      This cannot be undone. Echo will forget everything about you.
                    </p>
                  )}
                </div>

                <div
                  className={`relative w-full ${shake ? "animate-shake" : ""}`}
                  data-testid="container-clear-password"
                >
                  <Input
                    ref={inputRef}
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      setError(false);
                    }}
                    onKeyDown={handleKeyDown}
                    placeholder="Enter password"
                    className={`h-12 text-center font-mono pr-10 ${
                      error
                        ? "border-destructive focus-visible:ring-destructive"
                        : ""
                    }`}
                    data-testid="input-clear-password"
                    disabled={loading}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="absolute right-1 top-1/2 -translate-y-1/2 h-8 w-8"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </Button>
                </div>

                {error && (
                  <p
                    className="text-destructive text-sm"
                    data-testid="text-clear-error"
                  >
                    Incorrect password
                  </p>
                )}

                <div className="flex gap-2 w-full">
                  <Button
                    variant="ghost"
                    className="flex-1"
                    onClick={() => {
                      setClearMode(null);
                      setPassword("");
                      setError(false);
                    }}
                    data-testid="button-cancel-clear"
                  >
                    Cancel
                  </Button>
                  <Button
                    variant="destructive"
                    className="flex-1"
                    onClick={verifyAndClear}
                    disabled={loading || !password.trim()}
                    data-testid="button-confirm-clear"
                  >
                    {loading ? "Verifying..." : clearMode === "chat" ? "Clear" : "Reset All"}
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
