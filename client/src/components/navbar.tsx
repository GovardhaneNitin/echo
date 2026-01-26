import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Mail, Lock } from "lucide-react";
import { ThemeToggle } from "./theme-toggle";
import { SettingsDialog } from "./settings-dialog";
import { cn } from "@/lib/utils";

interface NavbarProps {
  isEmailMode: boolean;
  onToggleEmailMode: () => void;
  onClearChat: () => void;
  onLock: () => void;
}

function DigitalClock({
  timezone,
  label,
}: {
  timezone: string;
  label: string;
}) {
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
    <div
      className="flex flex-col items-center px-2"
      data-testid={`clock-${label.toLowerCase()}`}
    >
      <span className="text-[10px] text-muted-foreground uppercase tracking-wider">
        {label}
      </span>
      <span className="font-mono text-sm font-medium tabular-nums">{time}</span>
    </div>
  );
}

export function Navbar({
  isEmailMode,
  onToggleEmailMode,
  onClearChat,
  onLock,
}: NavbarProps) {
  return (
    <header
      className="relative flex items-center justify-between gap-4 px-4 py-3 border-b border-border bg-background/80 backdrop-blur-sm"
      data-testid="header-navbar"
    >
      <div className="flex items-center gap-3">
        <div className="flex items-center justify-center w-10 h-10 rounded-full bg-gradient-to-br from-violet-500 via-purple-500 to-indigo-600 shadow-lg shadow-purple-500/50">
          <svg
            width="22"
            height="22"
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
        <span
          className="text-xl font-bold tracking-tight bg-gradient-to-r from-primary to-purple-400 bg-clip-text text-transparent"
          data-testid="text-logo"
        >
          Echo
        </span>
      </div>

      <div className="hidden sm:flex absolute left-1/2 -translate-x-1/2">
        <div
          className="flex items-center gap-1 px-3 py-1 rounded-lg bg-card border border-card-border"
          data-testid="container-clocks"
        >
          <DigitalClock timezone="Asia/Kolkata" label="India" />
          <div className="w-px h-8 bg-border mx-1" />
          <DigitalClock timezone="Europe/Rome" label="Italy" />
        </div>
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
