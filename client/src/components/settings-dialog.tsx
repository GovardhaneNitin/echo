import { useState, useRef, useEffect } from "react";
import { Settings, Trash2, Lock, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

interface SettingsDialogProps {
  onClearChat: () => void;
}

const CORRECT_PASSWORD = "2082";

export function SettingsDialog({ onClearChat }: SettingsDialogProps) {
  const [open, setOpen] = useState(false);
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [digits, setDigits] = useState(["", "", "", ""]);
  const [error, setError] = useState(false);
  const [shake, setShake] = useState(false);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    if (showClearConfirm) {
      setTimeout(() => inputRefs.current[0]?.focus(), 100);
    }
  }, [showClearConfirm]);

  const resetState = () => {
    setShowClearConfirm(false);
    setDigits(["", "", "", ""]);
    setError(false);
    setShake(false);
  };

  const handleClose = () => {
    setOpen(false);
    resetState();
  };

  const handleDigitChange = (index: number, value: string) => {
    if (!/^\d*$/.test(value)) return;

    const newDigits = [...digits];
    newDigits[index] = value.slice(-1);
    setDigits(newDigits);
    setError(false);

    if (value && index < 3) {
      inputRefs.current[index + 1]?.focus();
    }

    if (newDigits.every((d) => d !== "") && index === 3) {
      const enteredPassword = newDigits.join("");
      if (enteredPassword === CORRECT_PASSWORD) {
        onClearChat();
        handleClose();
      } else {
        setError(true);
        setShake(true);
        setTimeout(() => {
          setShake(false);
          setDigits(["", "", "", ""]);
          inputRefs.current[0]?.focus();
        }, 500);
      }
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === "Backspace" && !digits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 4);
    if (pasted.length === 4) {
      const newDigits = pasted.split("");
      setDigits(newDigits);
      if (pasted === CORRECT_PASSWORD) {
        onClearChat();
        handleClose();
      } else {
        setError(true);
        setShake(true);
        setTimeout(() => {
          setShake(false);
          setDigits(["", "", "", ""]);
          inputRefs.current[0]?.focus();
        }, 500);
      }
    }
  };

  return (
    <Dialog open={open} onOpenChange={(isOpen) => {
      setOpen(isOpen);
      if (!isOpen) resetState();
    }}>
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
          <DialogDescription>
            Manage your Echo preferences
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-4 py-4">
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
                <p className="font-medium text-destructive mb-1">Confirm Deletion</p>
                <p className="text-sm text-muted-foreground flex items-center justify-center gap-2">
                  <Lock className="w-3 h-3" />
                  Enter password to delete all data
                </p>
              </div>

              <div
                className={`flex gap-2 ${shake ? "animate-shake" : ""}`}
                onPaste={handlePaste}
                data-testid="container-clear-password"
              >
                {digits.map((digit, index) => (
                  <Input
                    key={index}
                    ref={(el) => (inputRefs.current[index] = el)}
                    type="password"
                    inputMode="numeric"
                    maxLength={1}
                    value={digit}
                    onChange={(e) => handleDigitChange(index, e.target.value)}
                    onKeyDown={(e) => handleKeyDown(index, e)}
                    className={`w-12 h-12 text-center text-xl font-mono ${
                      error ? "border-destructive focus-visible:ring-destructive" : ""
                    }`}
                    data-testid={`input-clear-digit-${index}`}
                  />
                ))}
              </div>

              {error && (
                <p className="text-destructive text-sm" data-testid="text-clear-error">
                  Incorrect password
                </p>
              )}

              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setShowClearConfirm(false);
                  setDigits(["", "", "", ""]);
                  setError(false);
                }}
                data-testid="button-cancel-clear"
              >
                Cancel
              </Button>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
