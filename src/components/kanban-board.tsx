"use client";

import { useMemo, useState } from "react";
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  KeyboardSensor,
  useSensor,
  useSensors,
  useDroppable,
  closestCorners,
  pointerWithin,
  rectIntersection,
  type DragStartEvent,
  type DragEndEvent,
  type DragOverEvent,
} from "@dnd-kit/core";
import {
  useSortable,
  sortableKeyboardCoordinates,
  SortableContext,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import type { Item } from "@/lib/types";
import { ITEM_STATUSES, ITEM_STATUS_META, type ItemStatus } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Plus, GripVertical } from "lucide-react";

interface KanbanBoardProps {
  items: Item[];
  canManage: boolean;
  onStatusChange: (id: string, status: ItemStatus) => void;
  onReorder?: (reorderItems: { id: string; sortOrder: number }[]) => void;
  onOpen: (item: Item) => void;
  onAddInColumn: (status: ItemStatus) => void;
}

export function KanbanBoard({
  items,
  canManage,
  onStatusChange,
  onReorder,
  onOpen,
  onAddInColumn,
}: KanbanBoardProps) {
  const [activeId, setActiveId] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 6 },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const grouped = useMemo(() => {
    const acc: Record<ItemStatus, Item[]> = {} as Record<ItemStatus, Item[]>;
    for (const s of ITEM_STATUSES) acc[s] = [];
    for (const it of items) {
      (acc[it.status] ??= []).push(it);
    }
    // Sort each column by sortOrder for stable positioning
    for (const s of ITEM_STATUSES) {
      acc[s].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
    }
    return acc;
  }, [items]);

  const activeItem = useMemo(
    () => items.find((i) => i.id === activeId) ?? null,
    [items, activeId]
  );

  function handleDragStart(e: DragStartEvent) {
    setActiveId(String(e.active.id));
  }

  function handleDragOver(e: DragOverEvent) {
    const { active, over } = e;
    if (!over) return;
    // If hovering over a column droppable id (a status), we don't reorder here —
    // we let handleDragEnd finalize the status change to keep the API simple.
  }

  function handleDragEnd(e: DragEndEvent) {
    const { active, over } = e;
    setActiveId(null);
    if (!over) return;

    const activeItemId = String(active.id);
    const overId = String(over.id);

    // Find the dragged item
    const dragged = items.find((i) => i.id === activeItemId);
    if (!dragged) return;

    // Determine target status: either the column directly, or the status of the hovered item
    let targetStatus: ItemStatus | null = null;
    let overItemId: string | null = null;
    if (ITEM_STATUSES.includes(overId as ItemStatus)) {
      targetStatus = overId as ItemStatus;
    } else {
      const overItem = items.find((i) => i.id === overId);
      if (overItem) {
        targetStatus = overItem.status;
        overItemId = overItem.id;
      }
    }

    if (!targetStatus) return;

    // Cross-column: change status
    if (targetStatus !== dragged.status) {
      onStatusChange(activeItemId, targetStatus);
      return;
    }

    // Intra-column reorder (same status, dropped on a sibling item)
    if (overItemId && overItemId !== activeItemId && onReorder) {
      const columnItems = grouped[targetStatus];
      const oldIndex = columnItems.findIndex((i) => i.id === activeItemId);
      const newIndex = columnItems.findIndex((i) => i.id === overItemId);
      if (oldIndex === -1 || newIndex === -1 || oldIndex === newIndex) return;

      // Build the reordered list and assign new sortOrders
      const reordered = [...columnItems];
      const [moved] = reordered.splice(oldIndex, 1);
      reordered.splice(newIndex, 0, moved);
      onReorder(reordered.map((it, idx) => ({ id: it.id, sortOrder: idx })));
    }
  }

  function collisionDetection(args: Parameters<typeof rectIntersection>[0]) {
    // First try pointerWithin for precise column targeting
    const pointer = pointerWithin(args);
    if (pointer.length > 0) return pointer;
    const corners = closestCorners(args);
    if (corners.length > 0) return corners;
    return rectIntersection(args);
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={collisionDetection}
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDragEnd={handleDragEnd}
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
        {ITEM_STATUSES.map((status) => (
          <KanbanColumn
            key={status}
            status={status}
            items={grouped[status]}
            canManage={canManage}
            onOpen={onOpen}
            onAddInColumn={onAddInColumn}
          />
        ))}
      </div>
      <DragOverlay dropAnimation={{ duration: 200, easing: "cubic-bezier(0.18, 0.67, 0.6, 1.22)" }}>
        {activeItem ? (
          <div className="rotate-3 opacity-90">
            <KanbanCard item={activeItem} dragging />
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}

function KanbanColumn({
  status,
  items,
  canManage,
  onOpen,
  onAddInColumn,
}: {
  status: ItemStatus;
  items: Item[];
  canManage: boolean;
  onOpen: (item: Item) => void;
  onAddInColumn: (status: ItemStatus) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: status });
  const meta = ITEM_STATUS_META[status];

  return (
    <div className="flex min-w-0 flex-col">
      <div
        ref={setNodeRef}
        className={cn(
          "flex min-h-[200px] flex-1 flex-col rounded-xl border bg-muted/30 transition-colors",
          isOver && "border-primary/50 bg-primary/5 ring-2 ring-primary/20"
        )}
      >
        {/* Column header */}
        <div className="flex items-center gap-2 border-b px-3 py-2.5">
          <span className={cn("h-2 w-2 rounded-full", meta.dot)} />
          <span className="text-sm font-semibold">{meta.label}</span>
          <Badge variant="secondary" className="ml-auto rounded-full text-xs">{items.length}</Badge>
        </div>

        {/* Items list */}
        <div className="flex max-h-[60vh] flex-col gap-2 overflow-y-auto p-2 scrollbar-thin">
          <SortableContext items={items.map((i) => i.id)} strategy={verticalListSortingStrategy}>
            {items.map((item) => (
              <SortableCard
                key={item.id}
                item={item}
                canManage={canManage}
                onOpen={onOpen}
              />
            ))}
          </SortableContext>
          {items.length === 0 && (
            <p className="py-6 text-center text-xs text-muted-foreground">
              {isOver ? "Drop here" : "No items"}
            </p>
          )}
          {canManage && (
            <button
              onClick={() => onAddInColumn(status)}
              className="flex items-center justify-center gap-1.5 rounded-lg border border-dashed py-2 text-xs text-muted-foreground transition-colors hover:border-primary/50 hover:text-primary"
            >
              <Plus className="h-3 w-3" /> Add
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function SortableCard({
  item,
  canManage,
  onOpen,
}: {
  item: Item;
  canManage: boolean;
  onOpen: (item: Item) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: item.id,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      className={cn(isDragging && "opacity-40")}
    >
      <KanbanCard
        item={item}
        onOpen={onOpen}
        dragHandleProps={canManage ? listeners : undefined}
        canManage={canManage}
      />
    </div>
  );
}

// Shared card renderer (used both for sortable cards and the drag overlay)
function KanbanCard({
  item,
  onOpen,
  dragHandleProps,
  canManage,
  dragging,
}: {
  item: Item;
  onOpen?: (item: Item) => void;
  dragHandleProps?: Record<string, unknown>;
  canManage?: boolean;
  dragging?: boolean;
}) {
  return (
    <div
      className={cn(
        "group rounded-lg border bg-card p-3 shadow-sm transition-all",
        dragging ? "shadow-lg ring-2 ring-primary/40" : "hover:shadow-md hover:border-primary/30",
        onOpen && "cursor-pointer"
      )}
      onClick={onOpen ? () => onOpen(item) : undefined}
    >
      <div className="flex items-start gap-2">
        <p className="min-w-0 flex-1 text-sm font-medium leading-tight">{item.name}</p>
        {canManage && dragHandleProps && (
          <button
            {...dragHandleProps}
            onClick={(e) => e.stopPropagation()}
            className="cursor-grab rounded text-muted-foreground opacity-0 transition-opacity hover:text-foreground group-hover:opacity-100 active:cursor-grabbing"
            title="Drag to change status"
            aria-label="Drag handle"
          >
            <GripVertical className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {item.description && (
        <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{item.description}</p>
      )}

      {item.scene && (
        <div className="mt-2 flex items-center gap-1.5">
          <Badge variant="outline" className="font-mono text-[10px]">{item.scene.code}</Badge>
          {item.shot && <Badge variant="outline" className="font-mono text-[10px]">{item.shot.code}</Badge>}
        </div>
      )}

      <div className="mt-2.5 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <PriorityBadgeMini priority={item.priority} />
          <Badge variant="outline" className="text-[10px] uppercase">{item.type}</Badge>
        </div>
      </div>
    </div>
  );
}

function PriorityBadgeMini({ priority }: { priority: string }) {
  const map: Record<string, string> = {
    LOW: "bg-slate-100 text-slate-600 border-slate-200",
    MEDIUM: "bg-sky-100 text-sky-700 border-sky-200",
    HIGH: "bg-orange-100 text-orange-700 border-orange-200",
    URGENT: "bg-rose-100 text-rose-700 border-rose-200",
  };
  return (
    <Badge variant="outline" className={cn("text-[10px] font-medium", map[priority] ?? map.MEDIUM)}>
      {priority}
    </Badge>
  );
}
