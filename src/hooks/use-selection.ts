"use client";

import { useCallback, useState } from "react";

// Generic multi-select hook for bulk actions on list/table data.
export function useSelection<TId extends string>() {
  const [selected, setSelected] = useState<Set<TId>>(new Set());
  const [selectionMode, setSelectionMode] = useState(false);

  const toggle = useCallback((id: TId) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const selectAll = useCallback((ids: TId[]) => {
    setSelected(new Set(ids));
  }, []);

  const clearAll = useCallback(() => {
    setSelected(new Set());
  }, []);

  const enterSelectionMode = useCallback(() => {
    setSelectionMode(true);
  }, []);

  const exitSelectionMode = useCallback(() => {
    setSelectionMode(false);
    setSelected(new Set());
  }, []);

  const isSelected = useCallback((id: TId) => selected.has(id), [selected]);

  return {
    selected,
    selectedIds: Array.from(selected) as TId[],
    selectedCount: selected.size,
    selectionMode,
    hasSelection: selected.size > 0,
    toggle,
    selectAll,
    clearAll,
    enterSelectionMode,
    exitSelectionMode,
    isSelected,
  };
}
