import { useState, useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Brain, Save, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export function MemoryEditor() {
  const [open, setOpen] = useState(false);
  const [content, setContent] = useState("");
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch memory content
  const { data, isLoading, refetch } = useQuery<{ content: string }>({
    queryKey: ["/api/memory"],
    enabled: open,
  });

  // Update local state when data loads
  useEffect(() => {
    if (data?.content) {
      setContent(data.content);
    }
  }, [data]);

  // Save mutation
  const saveMutation = useMutation({
    mutationFn: async (newContent: string) => {
      const response = await apiRequest("PUT", "/api/memory", {
        content: newContent,
      });
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Memory saved! 🧠",
        description: "Echo will remember these changes.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/memory"] });
    },
    onError: () => {
      toast({
        title: "Failed to save",
        description: "Could not update memory. Try again.",
        variant: "destructive",
      });
    },
  });

  const handleSave = () => {
    saveMutation.mutate(content);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8"
          title="Edit Memory"
        >
          <Brain className="h-4 w-4" />
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[80vh]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Brain className="h-5 w-5" />
            Echo's Memory
          </DialogTitle>
          <DialogDescription>
            Edit what Echo remembers about you. This is stored in MEMORY.md.
          </DialogDescription>
        </DialogHeader>

        {isLoading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin" />
          </div>
        ) : (
          <div className="space-y-4">
            <Textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              className="min-h-[400px] font-mono text-sm"
              placeholder="# Echo Memory

## Identity
- Name: Your name here

## Preferences
- Add your preferences...
"
            />
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleSave} disabled={saveMutation.isPending}>
                {saveMutation.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                ) : (
                  <Save className="h-4 w-4 mr-2" />
                )}
                Save Memory
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
