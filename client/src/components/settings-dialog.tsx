import { useState, useRef, useEffect } from "react";
import { Settings, Trash2, Lock, Brain, Eye, EyeOff } from "lucide-react";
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
}

export function SettingsDialog({ onClearChat }: SettingsDialogProps) {
  const [open, setOpen] = useState(false);
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState(false);
  const [shake, setShake] = useState(false);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (showClearConfirm) {
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [showClearConfirm]);

  const resetState = () => {
    setShowClearConfirm(false);
    setPassword("");
    setError(false);
    setShake(false);
    setShowPassword(false);
  };

  const handleClose = () => {
    setOpen(false);
    resetState();
  };

  const verifyAndClear = async () => {
    if (!password.trim()) return;

    setLoading(true);
    try {
      // Verify password using the auth API
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });

      if (response.ok) {
        onClearChat();
        handleClose();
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
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      verifyAndClear();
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
            <Settings className="w-5 h-5" />
            Settings
          </DialogTitle>
          <DialogDescription>Manage your Echo preferences</DialogDescription>
        </DialogHeader>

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

          {/* Clear Chat Section */}
          {!showClearConfirm ? (
            <Button
              variant="destructive"
              className="w-full gap-2"
              onClick={() => setShowClearConfirm(true)}
              data-testid="button-clear-chat"
            >
              <Trash2 className="w-4 h-4" />
              Clear All Chat Data
            </Button>
          ) : (
            <div className="flex flex-col items-center gap-4 p-4 rounded-lg bg-destructive/10 border border-destructive/20">
              <div className="text-center">
                <p className="font-medium text-destructive mb-1">
                  Confirm Deletion
                </p>
                <p className="text-sm text-muted-foreground flex items-center justify-center gap-2">
                  <Lock className="w-3 h-3" />
                  Enter password to delete all data
                </p>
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
                    setShowClearConfirm(false);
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
                  {loading ? "Verifying..." : "Delete All"}
                </Button>
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
