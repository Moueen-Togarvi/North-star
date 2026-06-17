"use client";

import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api-client";
import type { ViewId, NavItem } from "@/lib/nav";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  FolderKanban,
  Layers,
  Users,
  FileCheck2,
  Images,
  CornerDownLeft,
  Search as SearchIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

type SearchResult = {
  kind: "project" | "item" | "performer" | "approval" | "asset";
  id: string;
  label: string;
  sub: string;
  status: string | null;
  view: ViewId;
  avatar?: string | null;
  thumbnail?: string | null;
};

const KIND_META: Record<SearchResult["kind"], { label: string; icon: typeof FolderKanban; color: string }> = {
  project: { label: "Projects", icon: FolderKanban, color: "text-violet-600 bg-violet-100 dark:bg-violet-950" },
  item: { label: "Workflow Items", icon: Layers, color: "text-sky-600 bg-sky-100 dark:bg-sky-950" },
  performer: { label: "Performers", icon: Users, color: "text-amber-600 bg-amber-100 dark:bg-amber-950" },
  approval: { label: "Approvals", icon: FileCheck2, color: "text-emerald-600 bg-emerald-100 dark:bg-emerald-950" },
  asset: { label: "Assets", icon: Images, color: "text-rose-600 bg-rose-100 dark:bg-rose-950" },
};

export function CommandPalette({
  open,
  onOpenChange,
  onNavigate,
  navItems,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onNavigate: (v: ViewId) => void;
  navItems: NavItem[];
}) {
  const [query, setQuery] = useState("");

  // Debounced search
  const { data } = useQuery({
    queryKey: ["search", query],
    queryFn: () => api.get<{ results: SearchResult[] }>(`/api/search?q=${encodeURIComponent(query)}`),
    enabled: query.length >= 1,
    staleTime: 10_000,
  });

  // Reset query when closed
  useEffect(() => {
    if (!open) {
      const t = setTimeout(() => setQuery(""), 200);
      return () => clearTimeout(t);
    }
  }, [open]);

  const results = data?.results ?? [];
  const grouped = results.reduce<Record<string, SearchResult[]>>((acc, r) => {
    (acc[r.kind] ??= []).push(r);
    return acc;
  }, {});

  return (
    <CommandDialog open={open} onOpenChange={onOpenChange} className="max-w-xl">
      <CommandInput placeholder="Search projects, items, performers, approvals, assets…" value={query} onValueChange={setQuery} />
      <CommandList className="max-h-[420px]">
        <CommandEmpty className="py-8 text-center text-sm text-muted-foreground">
          {query ? <span className="flex flex-col items-center gap-2"><SearchIcon className="h-6 w-6 text-muted-foreground/40" />No matches for &ldquo;{query}&rdquo;</span> : "Start typing to search…"}
        </CommandEmpty>

        {/* Navigation shortcuts when no query */}
        {!query && (
          <CommandGroup heading="Navigate">
            {navItems.map((item) => (
              <CommandItem
                key={item.id}
                value={`nav-${item.id}`}
                onSelect={() => onNavigate(item.id)}
                className="gap-3"
              >
                <div className="flex h-7 w-7 items-center justify-center rounded-md bg-muted text-muted-foreground">
                  <item.icon className="h-3.5 w-3.5" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium">{item.label}</p>
                  <p className="truncate text-xs text-muted-foreground">{item.description}</p>
                </div>
              </CommandItem>
            ))}
          </CommandGroup>
        )}

        {/* Search results grouped by kind */}
        {query && Object.entries(grouped).map(([kind, items]) => {
          const meta = KIND_META[kind as SearchResult["kind"]];
          const Icon = meta.icon;
          return (
            <CommandGroup key={kind} heading={meta.label}>
              {items.map((r) => (
                <CommandItem
                  key={`${r.kind}-${r.id}`}
                  value={`${r.kind}-${r.id}-${r.label}`}
                  onSelect={() => onNavigate(r.view)}
                  className="gap-3"
                >
                  <div className={cn("flex h-7 w-7 shrink-0 items-center justify-center rounded-md", meta.color)}>
                    <Icon className="h-3.5 w-3.5" />
                  </div>
                  {r.kind === "performer" && (
                    <Avatar className="h-6 w-6 shrink-0">
                      <AvatarImage src={r.avatar ?? undefined} />
                      <AvatarFallback className="bg-primary/10 text-primary text-[9px]">{r.label.slice(0, 2).toUpperCase()}</AvatarFallback>
                    </Avatar>
                  )}
                  {r.kind === "asset" && r.thumbnail && (
                    <img src={r.thumbnail} alt="" className="h-6 w-6 shrink-0 rounded object-cover" />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{r.label}</p>
                    {r.sub && <p className="truncate text-xs text-muted-foreground">{r.sub}</p>}
                  </div>
                  {r.status && (
                    <span className="rounded border px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">{r.status}</span>
                  )}
                  <CornerDownLeft className="h-3 w-3 text-muted-foreground/50" />
                </CommandItem>
              ))}
            </CommandGroup>
          );
        })}

        {query && results.length > 0 && (
          <>
            <CommandSeparator />
            <CommandGroup>
              <CommandItem disabled className="justify-center text-xs text-muted-foreground">
                {results.length} result{results.length === 1 ? "" : "s"} · press <kbd className="mx-1 rounded border bg-muted px-1 font-mono">↵</kbd> to open
              </CommandItem>
            </CommandGroup>
          </>
        )}
      </CommandList>
    </CommandDialog>
  );
}
