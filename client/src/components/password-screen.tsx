import { useState, useRef, useEffect } from "react";
import { Laptop, Lock, Eye, EyeOff } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

interface PasswordScreenProps {
  onSuccess: () => void;
}

export function PasswordScreen({ onSuccess }: PasswordScreenProps) {
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState(false);
  const [shake, setShake] = useState(false);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const authenticate = async (pwd: string) => {
    if (!pwd.trim()) return;

    setLoading(true);
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: pwd }),
      });

      if (response.ok) {
        const data = await response.json();
        // Store JWT token
        localStorage.setItem("echo_jwt_token", data.token);
        sessionStorage.setItem("echo_authenticated", "true");
        onSuccess();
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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    authenticate(password);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      authenticate(password);
    }
  };

  return (
    <div
      className="flex flex-col items-center justify-center min-h-screen bg-background p-4"
      data-testid="container-password-screen"
    >
      <div className="flex flex-col items-center gap-6 max-w-sm w-full">
        <div className="flex items-center justify-center w-20 h-20 rounded-xl bg-primary/10 glow-primary">
          <Laptop className="w-10 h-10 text-primary" />
        </div>

        <div className="text-center">
          <h1
            className="text-2xl font-bold mb-2"
            data-testid="text-password-title"
          >
            Echo
          </h1>
          <p className="text-muted-foreground text-sm flex items-center justify-center gap-2">
            <Lock className="w-4 h-4" />
            Enter your password
          </p>
        </div>

        <form onSubmit={handleSubmit} className="w-full space-y-4">
          <div
            className={`relative ${shake ? "animate-shake" : ""}`}
            data-testid="container-password-inputs"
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
              className={`h-14 text-center text-lg font-mono pr-12 ${
                error ? "border-destructive focus-visible:ring-destructive" : ""
              }`}
              data-testid="input-password"
              disabled={loading}
            />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="absolute right-2 top-1/2 -translate-y-1/2 h-8 w-8"
              onClick={() => setShowPassword(!showPassword)}
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </Button>
          </div>

          <Button
            type="submit"
            className="w-full h-12"
            disabled={loading || !password.trim()}
          >
            {loading ? "Unlocking..." : "Unlock"}
          </Button>
        </form>

        {error && (
          <p
            className="text-destructive text-sm"
            data-testid="text-password-error"
          >
            Incorrect password
          </p>
        )}
      </div>
    </div>
  );
}
