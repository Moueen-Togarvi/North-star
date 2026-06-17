"use client";

import { useEffect, useState, useCallback } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { type ViewId } from "@/lib/nav";

export interface ShortcutDef {
  key: string; // display key, e.g. "G then D", "?", "N"
  description: string;
  category: "navigation" | "actions" | "global";
}

// Static list of all shortcuts shown in the help dialog.
export const SHORTCUTS: ShortcutDef[] = [
  { key: "?", description: "Show this keyboard shortcuts help", category: "global" },
  { key: "⌘ K", description: "Open command palette / quick search", category: "global" },
  { key: "Esc", description: "Close dialogs / panels", category: "global" },
  { key: "G then D", description: "Go to Dashboard", category: "navigation" },
  { key: "G then P", description: "Go to Projects", category: "navigation" },
  { key: "G then W", description: "Go to Workflow Board", category: "navigation" },
  { key: "G then A", description: "Go to Media Assets", category: "navigation" },
  { key: "G then F", description: "Go to Performers", category: "navigation" },
  { key: "G then O", description: "Go to Approvals", category: "navigation" },
  { key: "G then R", description: "Go to Rights & Usage", category: "navigation" },
  { key: "G then E", description: "Go to Reports", category: "navigation" },
  { key: "G then U", description: "Go to User Management (admin)", category: "navigation" },
  { key: "G then L", description: "Go to Activity Log", category: "navigation" },
  { key: "G then S", description: "Go to Settings", category: "navigation" },
  { key: "N", description: "New item (context-aware: project / workflow item / approval)", category: "actions" },
  { key: "T", description: "Toggle dark / light theme", category: "actions" },
];

// Map of "G then X" second keys to view IDs.
const GO_MAP: Record<string, ViewId> = {
  d: "dashboard",
  p: "projects",
  w: "workflow",
  a: "assets",
  f: "performers",
  o: "approvals",
  r: "rights",
  e: "reports",
  u: "users",
  l: "activity",
  s: "settings",
};

export function useKeyboardShortcuts({
  onNavigate,
  onToggleTheme,
  onOpenPalette,
  onNewContextual,
  enabled,
}: {
  onNavigate: (v: ViewId) => void;
  onToggleTheme: () => void;
  onOpenPalette: () => void;
  onNewContextual: () => void;
  enabled: boolean;
}) {
  const [helpOpen, setHelpOpen] = useState(false);
  const [goMode, setGoMode] = useState(false);

  // Clear go-mode if no second key pressed within 1.2s
  useEffect(() => {
    if (!goMode) return;
    const t = setTimeout(() => setGoMode(false), 1200);
    return () => clearTimeout(t);
  }, [goMode]);

  const handler = useCallback(
    (e: KeyboardEvent) => {
      if (!enabled) return;

      const target = e.target as HTMLElement;
      const isTyping =
        target.tagName === "INPUT" ||
        target.tagName === "TEXTAREA" ||
        target.isContentEditable ||
        target.getAttribute("role") === "combobox" ||
        target.getAttribute("role") === "textbox";

      // ⌘K / Ctrl+K always works
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        onOpenPalette();
        return;
      }

      // Don't intercept single-key shortcuts while typing
      if (isTyping) return;

      // Esc: clear go-mode or close help
      if (e.key === "Escape") {
        setGoMode(false);
        setHelpOpen(false);
        return;
      }

      const key = e.key.toLowerCase();

      // If in go-mode, handle the second key
      if (goMode) {
        e.preventDefault();
        setGoMode(false);
        const view = GO_MAP[key];
        if (view) onNavigate(view);
        return;
      }

      // "?" opens help (Shift+/)
      if (e.key === "?" || (e.shiftKey && e.key === "/")) {
        e.preventDefault();
        setHelpOpen((v) => !v);
        return;
      }

      // "g" enters go-mode
      if (key === "g" && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        setGoMode(true);
        return;
      }

      // "n" triggers contextual new action
      if (key === "n" && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        onNewContextual();
        return;
      }

      // "t" toggles theme
      if (key === "t" && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        onToggleTheme();
        return;
      }
    },
    [enabled, goMode, onNavigate, onToggleTheme, onOpenPalette, onNewContextual]
  );

  useEffect(() => {
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [handler]);

  return { helpOpen, setHelpOpen, goMode };
}

export function KeyboardShortcutsDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
}) {
  const categories: { id: ShortcutDef["category"]; label: string }[] = [
    { id: "global", label: "Global" },
    { id: "navigation", label: "Navigation" },
    { id: "actions", label: "Actions" },
  ];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Keyboard Shortcuts</DialogTitle>
          <DialogDescription>
            Speed up your workflow with these keyboard shortcuts.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-2">
          {categories.map((cat) => (
            <div key={cat.id}>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {cat.label}
              </p>
              <div className="space-y-1.5">
                {SHORTCUTS.filter((s) => s.category === cat.id).map((s) => (
                  <div key={s.key} className="flex items-center justify-between gap-3">
                    <span className="text-sm text-muted-foreground">{s.description}</span>
                    <kbd className="inline-flex items-center gap-0.5 rounded-md border bg-muted px-2 py-1 font-mono text-xs font-medium text-foreground shadow-sm">
                      {s.key}
                    </kbd>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
