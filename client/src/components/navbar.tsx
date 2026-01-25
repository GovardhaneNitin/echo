import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Laptop, Mail, Lock } from "lucide-react";
import { ThemeToggle } from "./theme-toggle";
import { SettingsDialog } from "./settings-dialog";
import { cn } from "@/lib/utils";

interface NavbarProps {
  isEmailMode: boolean;
  onToggleEmailMode: () => void;
  onClearChat: () => void;
  onLock: () => void;
}

function DigitalClock({ timezone, label }: { timezone: string; label: string }) {
  const [time, setTime] = useState("");

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      const timeStr = now.toLocaleTimeString("en-US", {
        timeZone: timezone,
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: true,
      });
      setTime(timeStr);
    };

    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, [timezone]);

  return (
    <div className="flex flex-col items-center px-2" data-testid={`clock-${label.toLowerCase()}`}>
      <span className="text-[10px] text-muted-foreground uppercase tracking-wider">{label}</span>
      <span className="font-mono text-sm font-medium tabular-nums">{time}</span>
    </div>
  );
}

export function Navbar({ isEmailMode, onToggleEmailMode, onClearChat, onLock }: NavbarProps) {
  return (
    <header className="flex items-center justify-between gap-4 px-4 py-3 border-b border-border bg-background/80 backdrop-blur-sm" data-testid="header-navbar">
      <div className="flex items-center gap-3">
        <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-gradient-to-br from-primary via-primary/80 to-purple-600 shadow-lg shadow-primary/25">
          <Laptop className="w-5 h-5 text-white" />
        </div>
        <div className="flex flex-col">
          <span className="text-lg font-bold tracking-tight bg-gradient-to-r from-primary to-purple-400 bg-clip-text text-transparent" data-testid="text-logo">
            Echo
          </span>
          <span className="text-[10px] text-muted-foreground -mt-1">Work Assistant</span>
        </div>
      </div>

      <div className="hidden sm:flex items-center gap-1 px-3 py-1 rounded-lg bg-card border border-card-border" data-testid="container-clocks">
        <DigitalClock timezone="Asia/Kolkata" label="India" />
        <div className="w-px h-8 bg-border mx-1" />
        <DigitalClock timezone="Europe/Rome" label="Italy" />
      </div>

      <div className="flex items-center gap-2">
        <Button
          variant={isEmailMode ? "default" : "outline"}
          size="sm"
          onClick={onToggleEmailMode}
          className={cn("gap-2")}
          data-testid="button-daily-report"
        >
          <Mail className="w-4 h-4" />
          <span className="hidden sm:inline">Daily Report</span>
        </Button>
        <SettingsDialog onClearChat={onClearChat} />
        <Button
          variant="ghost"
          size="icon"
          onClick={onLock}
          title="Lock"
          data-testid="button-lock"
        >
          <Lock className="w-4 h-4" />
        </Button>
        <ThemeToggle />
      </div>
    </header>
  );
}
