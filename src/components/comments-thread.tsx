"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, ApiError } from "@/lib/api-client";
import type { Comment } from "@/lib/types";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { MessageSquare, Loader2, Send } from "lucide-react";
import { timeAgo } from "@/components/shared";
import { useAuth } from "@/hooks/use-auth";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export function CommentsThread({
  entityType,
  entityId,
}: {
  entityType: string;
  entityId: string;
}) {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [content, setContent] = useState("");
  const queryKey = ["comments", entityType, entityId];

  const { data: comments, isLoading } = useQuery({
    queryKey,
    queryFn: () => api.get<Comment[]>(`/api/comments?entityType=${entityType}&entityId=${entityId}`),
    enabled: !!entityId,
  });

  const addComment = useMutation({
    mutationFn: (body: string) =>
      api.post("/api/comments", { entityType, entityId, content: body }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey });
      setContent("");
    },
    onError: (e) => toast.error(e instanceof ApiError ? e.message : "Failed to post comment"),
  });

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!content.trim()) return;
    addComment.mutate(content.trim());
  }

  return (
    <div className="rounded-lg border">
      <div className="flex items-center gap-2 border-b px-3 py-2">
        <MessageSquare className="h-4 w-4 text-primary" />
        <p className="text-sm font-semibold">Discussion</p>
        <span className="ml-auto text-xs text-muted-foreground">{comments?.length ?? 0} comments</span>
      </div>

      {/* Comments list */}
      {isLoading ? (
        <div className="flex justify-center py-6"><Loader2 className="h-4 w-4 animate-spin text-muted-foreground" /></div>
      ) : !comments || comments.length === 0 ? (
        <div className="px-3 py-6 text-center text-sm text-muted-foreground">
          <MessageSquare className="mx-auto mb-1.5 h-5 w-5 text-muted-foreground/40" />
          No comments yet. Start the discussion.
        </div>
      ) : (
        <ScrollArea className="max-h-64">
          <ul className="divide-y">
            {comments.map((c) => {
              const isMine = c.user?.id === user?.id;
              return (
                <li key={c.id} className="flex gap-2.5 px-3 py-2.5">
                  <Avatar className="h-7 w-7 shrink-0">
                    <AvatarImage src={c.user?.avatar ?? undefined} />
                    <AvatarFallback className={cn("text-[10px]", isMine ? "bg-primary/15 text-primary" : "bg-muted text-muted-foreground")}>
                      {c.user?.name?.slice(0, 2).toUpperCase() ?? "??"}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline gap-2">
                      <p className="text-sm font-medium">{c.user?.name ?? "Unknown"}{isMine && <span className="ml-1 text-[10px] text-muted-foreground">(you)</span>}</p>
                      <span className="text-[10px] text-muted-foreground">{timeAgo(c.createdAt)}</span>
                    </div>
                    <p className="mt-0.5 whitespace-pre-wrap text-sm text-foreground/90">{c.content}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        </ScrollArea>
      )}

      {/* Composer */}
      <form onSubmit={handleSubmit} className="border-t p-2.5">
        <div className="flex items-end gap-2">
          <Avatar className="h-7 w-7 shrink-0">
            <AvatarImage src={user?.avatar ?? undefined} />
            <AvatarFallback className="bg-primary/15 text-primary text-[10px]">{user?.name?.slice(0, 2).toUpperCase() ?? "??"}</AvatarFallback>
          </Avatar>
          <Textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Write a comment…"
            rows={2}
            className="min-h-[44px] resize-none text-sm"
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) handleSubmit(e);
            }}
          />
          <Button type="submit" size="icon" disabled={!content.trim() || addComment.isPending} className="h-9 w-9 shrink-0">
            {addComment.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
          </Button>
        </div>
        <p className="mt-1 px-1 text-[10px] text-muted-foreground">Press ⌘+Enter to send</p>
      </form>
    </div>
  );
}
