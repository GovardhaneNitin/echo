import { useState, useEffect } from "react";
import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/components/theme-provider";
import { PasswordScreen } from "@/components/password-screen";
import Home from "@/pages/home";
import NotFound from "@/pages/not-found";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Verify token on app load
    const verifyAuth = async () => {
      const token = localStorage.getItem("echo_jwt_token");

      if (!token) {
        setIsLoading(false);
        return;
      }

      try {
        const response = await fetch("/api/auth/verify", {
          headers: { Authorization: `Bearer ${token}` },
        });

        const data = await response.json();

        if (data.valid) {
          setIsAuthenticated(true);
          sessionStorage.setItem("echo_authenticated", "true");
        } else {
          // Token invalid or expired - clear it
          localStorage.removeItem("echo_jwt_token");
          sessionStorage.removeItem("echo_authenticated");
        }
      } catch (err) {
        console.error("Auth verification failed:", err);
      }

      setIsLoading(false);
    };

    verifyAuth();
  }, []);

  const handleAuthSuccess = () => {
    setIsAuthenticated(true);
  };

  return (
    <ThemeProvider defaultTheme="dark" storageKey="echo-theme">
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <Toaster />
          {isLoading ? (
            <div className="flex items-center justify-center min-h-screen bg-background">
              <div className="animate-pulse text-primary">Loading...</div>
            </div>
          ) : isAuthenticated ? (
            <Router />
          ) : (
            <PasswordScreen onSuccess={handleAuthSuccess} />
          )}
        </TooltipProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );
}

export default App;
