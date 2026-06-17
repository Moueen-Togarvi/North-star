"use client";

import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { X, Trash2, CheckSquare } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

// A floating action bar that appears when items are selected, showing the
// count and providing bulk action buttons.
export function BulkActionBar({
  selectedCount,
  onCancel,
  children,
}: {
  selectedCount: number;
  onCancel: () => void;
  children: ReactNode;
}) {
  return (
    <AnimatePresence>
      {selectedCount > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 20 }}
          transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
          className="fixed bottom-4 left-1/2 z-40 -translate-x-1/2 lg:left-[calc(50%+8rem)]"
        >
          <div className="flex items-center gap-2 rounded-xl border bg-card p-2 pl-4 shadow-xl ring-1 ring-border/50 backdrop-blur">
            <div className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-full bg-primary/10 text-primary">
                <CheckSquare className="h-4 w-4" />
              </div>
              <span className="text-sm font-medium">
                {selectedCount} selected
              </span>
            </div>
            <div className="mx-1 h-6 w-px bg-border" />
            <div className="flex items-center gap-1.5">
              {children}
            </div>
            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={onCancel} title="Clear selection">
              <X className="h-4 w-4" />
            </Button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// A compact selection toggle button for entering selection mode.
export function SelectModeButton({
  active,
  onClick,
}: {
  active: boolean;
  onClick: () => void;
}) {
  return (
    <Button
      variant={active ? "default" : "outline"}
      size="sm"
      onClick={onClick}
      className={cn("gap-1.5")}
    >
      <CheckSquare className="h-3.5 w-3.5" />
      {active ? "Done" : "Select"}
    </Button>
  );
}
