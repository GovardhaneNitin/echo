import { Button } from "@/components/ui/button";
import { Laptop, Mail } from "lucide-react";
import { ThemeToggle } from "./theme-toggle";
import { cn } from "@/lib/utils";

interface NavbarProps {
  isEmailMode: boolean;
  onToggleEmailMode: () => void;
}

export function Navbar({ isEmailMode, onToggleEmailMode }: NavbarProps) {
  return (
    <header className="flex items-center justify-between gap-4 px-4 py-3 border-b border-border bg-background/80 backdrop-blur-sm" data-testid="header-navbar">
      <div className="flex items-center gap-3">
        <div className="flex items-center justify-center w-9 h-9 rounded-md bg-primary/10 glow-primary">
          <Laptop className="w-5 h-5 text-primary" />
        </div>
        <span className="text-lg font-semibold tracking-tight" data-testid="text-logo">
          WorkMate
        </span>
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
        <ThemeToggle />
      </div>
    </header>
  );
}
