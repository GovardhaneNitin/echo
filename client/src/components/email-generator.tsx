import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Mail,
  Sparkles,
  Copy,
  Check,
  FileText,
  MessageSquare,
  ArrowRight,
  RefreshCw,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { EmailResponse } from "@shared/schema";

interface EmailGeneratorProps {
  onGenerate: (context: string, type: string) => Promise<EmailResponse | null>;
  isLoading: boolean;
  onClose: () => void;
}

const emailTypes = [
  {
    id: "daily_report",
    label: "Daily Report",
    description: "End of day work summary",
    icon: FileText,
  },
  {
    id: "reply",
    label: "Reply",
    description: "Professional email response",
    icon: MessageSquare,
  },
  {
    id: "followup",
    label: "Follow-up",
    description: "Check on pending items",
    icon: ArrowRight,
  },
];

export function EmailGenerator({ onGenerate, isLoading, onClose }: EmailGeneratorProps) {
  const [context, setContext] = useState("");
  const [selectedType, setSelectedType] = useState("daily_report");
  const [generatedEmail, setGeneratedEmail] = useState<EmailResponse | null>(null);
  const [copiedSubject, setCopiedSubject] = useState(false);
  const [copiedBody, setCopiedBody] = useState(false);

  const handleGenerate = async () => {
    if (!context.trim()) return;
    const email = await onGenerate(context.trim(), selectedType);
    if (email) {
      setGeneratedEmail(email);
    }
  };

  const copyToClipboard = async (text: string, type: "subject" | "body") => {
    await navigator.clipboard.writeText(text);
    if (type === "subject") {
      setCopiedSubject(true);
      setTimeout(() => setCopiedSubject(false), 2000);
    } else {
      setCopiedBody(true);
      setTimeout(() => setCopiedBody(false), 2000);
    }
  };

  const handleReset = () => {
    setContext("");
    setGeneratedEmail(null);
  };

  return (
    <div className="flex flex-col h-full" data-testid="container-email-generator">
      <div className="flex items-center justify-between gap-3 p-4 border-b border-border bg-background/50 backdrop-blur-sm" data-testid="header-email-generator">
        <div className="flex items-center gap-3">
          <Mail className="w-5 h-5 text-primary" />
          <div className="flex flex-col">
            <h1 className="font-semibold" data-testid="text-email-title">Daily Report Email Generator</h1>
            <p className="text-xs text-muted-foreground" data-testid="text-email-description">
              Share your work context and get a professional email ready to copy
            </p>
          </div>
        </div>
        <Button
          size="icon"
          variant="ghost"
          onClick={onClose}
          data-testid="button-close-email"
        >
          <X className="w-4 h-4" />
        </Button>
      </div>

      <ScrollArea className="flex-1 p-4">
        <div className="max-w-3xl mx-auto space-y-6">
          <div className="space-y-3">
            <Label className="text-sm font-medium" data-testid="label-email-type">Email Type</Label>
            <div className="grid grid-cols-3 gap-3" data-testid="container-email-types">
              {emailTypes.map((type) => (
                <button
                  key={type.id}
                  onClick={() => setSelectedType(type.id)}
                  className={cn(
                    "flex flex-col items-center gap-2 p-4 rounded-lg border transition-colors text-center hover-elevate",
                    selectedType === type.id
                      ? "border-primary bg-primary/5"
                      : "border-input bg-card"
                  )}
                  data-testid={`button-email-type-${type.id}`}
                >
                  <type.icon
                    className={cn(
                      "w-5 h-5",
                      selectedType === type.id ? "text-primary" : "text-muted-foreground"
                    )}
                  />
                  <div>
                    <p className="text-sm font-medium" data-testid={`text-type-label-${type.id}`}>{type.label}</p>
                    <p className="text-xs text-muted-foreground">{type.description}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            <Label htmlFor="work-context" className="text-sm font-medium" data-testid="label-work-context">
              Your Work Context
            </Label>
            <Textarea
              id="work-context"
              value={context}
              onChange={(e) => setContext(e.target.value)}
              placeholder={
                selectedType === "daily_report"
                  ? "Share what you worked on today, tasks completed, pending items, and any blockers..."
                  : selectedType === "reply"
                  ? "Paste the email you need to reply to and explain how you want to respond..."
                  : "Describe what you're following up on and any context needed..."
              }
              className="min-h-[200px] resize-none text-sm"
              disabled={isLoading}
              data-testid="input-work-context"
            />
            <p className="text-xs text-muted-foreground" data-testid="text-context-hint">
              Be as detailed as possible. Include specific tasks, names, and outcomes for the best results.
            </p>
          </div>

          <div className="flex gap-3" data-testid="container-actions">
            <Button
              onClick={handleGenerate}
              disabled={!context.trim() || isLoading}
              className="flex-1"
              data-testid="button-generate-email"
            >
              {isLoading ? (
                <>
                  <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                  Generating...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 mr-2" />
                  Generate Email
                </>
              )}
            </Button>
            {generatedEmail && (
              <Button variant="outline" onClick={handleReset} data-testid="button-reset-email">
                Start Over
              </Button>
            )}
          </div>

          {generatedEmail && (
            <Card className="mt-6" data-testid="card-generated-email">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Badge variant="secondary" className="gap-1" data-testid="badge-generated">
                      <Check className="w-3 h-3" />
                      Generated
                    </Badge>
                  </div>
                </div>
                <CardTitle className="text-base" data-testid="text-card-title">Your Professional Email</CardTitle>
                <CardDescription data-testid="text-card-description">
                  Copy the subject and body below to use in your email client
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2" data-testid="container-subject">
                  <div className="flex items-center justify-between">
                    <Label className="text-xs text-muted-foreground uppercase tracking-wider" data-testid="label-subject">
                      Subject
                    </Label>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => copyToClipboard(generatedEmail.subject, "subject")}
                      data-testid="button-copy-subject"
                    >
                      {copiedSubject ? (
                        <>
                          <Check className="w-3 h-3 mr-1" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3 mr-1" />
                          Copy
                        </>
                      )}
                    </Button>
                  </div>
                  <div className="p-3 rounded-md bg-muted/50 border border-input">
                    <p className="text-sm font-medium" data-testid="text-email-subject">
                      {generatedEmail.subject}
                    </p>
                  </div>
                </div>

                <div className="space-y-2" data-testid="container-body">
                  <div className="flex items-center justify-between">
                    <Label className="text-xs text-muted-foreground uppercase tracking-wider" data-testid="label-body">
                      Email Body
                    </Label>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => copyToClipboard(generatedEmail.body, "body")}
                      data-testid="button-copy-body"
                    >
                      {copiedBody ? (
                        <>
                          <Check className="w-3 h-3 mr-1" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3 mr-1" />
                          Copy
                        </>
                      )}
                    </Button>
                  </div>
                  <div className="p-4 rounded-md bg-muted/50 border border-input">
                    <pre
                      className="text-sm whitespace-pre-wrap font-sans"
                      data-testid="text-email-body"
                    >
                      {generatedEmail.body}
                    </pre>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </ScrollArea>
    </div>
  );
}
