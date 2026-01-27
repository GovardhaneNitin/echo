import { useState, useRef, useEffect } from "react";
import { Laptop, Lock } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

interface PasswordScreenProps {
  onSuccess: () => void;
}

export function PasswordScreen({ onSuccess }: PasswordScreenProps) {
  const [digits, setDigits] = useState(["", "", "", ""]);
  const [error, setError] = useState(false);
  const [shake, setShake] = useState(false);
  const [loading, setLoading] = useState(false);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    inputRefs.current[0]?.focus();
  }, []);

  const authenticate = async (password: string) => {
    setLoading(true);
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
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
        setDigits(["", "", "", ""]);
        inputRefs.current[0]?.focus();
      }, 500);
    } finally {
      setLoading(false);
    }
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
      authenticate(enteredPassword);
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === "Backspace" && !digits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const pasted = e.clipboardData
      .getData("text")
      .replace(/\D/g, "")
      .slice(0, 4);
    if (pasted.length === 4) {
      const newDigits = pasted.split("");
      setDigits(newDigits);
      authenticate(pasted);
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
            Enter your 4-digit password
          </p>
        </div>

        <div
          className={`flex gap-3 ${shake ? "animate-shake" : ""}`}
          onPaste={handlePaste}
          data-testid="container-password-inputs"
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
              className={`w-14 h-14 text-center text-2xl font-mono ${
                error ? "border-destructive focus-visible:ring-destructive" : ""
              }`}
              data-testid={`input-password-digit-${index}`}
            />
          ))}
        </div>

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
