"use client";

import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { useIsMobile } from "@/hooks/use-mobile";
import { navForRole, type ViewId } from "@/lib/nav";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { RoleBadge } from "@/components/status-badges";
import { LoginView } from "@/components/views/login-view";
import { DashboardView } from "@/components/views/dashboard-view";
import { ProjectsView } from "@/components/views/projects-view";
import { WorkflowView } from "@/components/views/workflow-view";
import { AssetsView } from "@/components/views/assets-view";
import { PerformersView } from "@/components/views/performers-view";
import { ApprovalsView } from "@/components/views/approvals-view";
import { RightsView } from "@/components/views/rights-view";
import { ReportsView } from "@/components/views/reports-view";
import { UsersView } from "@/components/views/users-view";
import { ActivityView } from "@/components/views/activity-view";
import { SettingsView } from "@/components/views/settings-view";
import { CommandPalette } from "@/components/command-palette";
import { NotificationsBell } from "@/components/notifications-bell";
import { useKeyboardShortcuts, KeyboardShortcutsDialog } from "@/components/keyboard-shortcuts";
import { ROLE_LABELS, hasPermission } from "@/lib/constants";
import { api } from "@/lib/api-client";
import type { ApprovalRequest } from "@/lib/types";
import {
  Clapperboard,
  LogOut,
  Menu,
  Moon,
  Sun,
  User as UserIcon,
  Loader2,
  Search,
  Command,
  Bell,
  Keyboard,
} from "lucide-react";
import { useTheme } from "next-themes";
import { toast } from "sonner";

export function AppShell() {
  const { user, loading, logout } = useAuth();
  const { theme, setTheme } = useTheme();
  const isMobile = useIsMobile();
  const [view, setView] = useState<ViewId>("dashboard");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  const navItems = useMemo(() => (user ? navForRole(user.role) : []), [user]);

  function navigateTo(v: ViewId) {
    setView(v);
    setMobileNavOpen(false);
    setPaletteOpen(false);
  }

  // Contextual "new" action: shows a hint about which view to use.
  function handleContextualNew() {
    const hints: Partial<Record<ViewId, string>> = {
      projects: "Use the \"New Project\" button to create a project.",
      workflow: "Use the \"New Item\" button to add a workflow item.",
      approvals: "Use the \"New Request\" button to create an approval.",
      performers: "Use the \"Add Performer\" button to add a performer.",
      assets: "Use the \"Upload\" button to upload a media asset.",
      rights: "Use the \"New Record\" button to add a rights record.",
    };
    const hint = hints[view];
    if (hint) {
      toast.info(hint);
    } else {
      toast.info("Switch to a module (Projects, Workflow, Approvals…) then press N to create.");
    }
  }

  const { helpOpen, setHelpOpen } = useKeyboardShortcuts({
    enabled: !loading && !!user,
    onNavigate: (v) => {
      // Only navigate if the user has permission for that view
      if (navItems.some((i) => i.id === v)) {
        navigateTo(v);
      }
    },
    onToggleTheme: () => setTheme(theme === "dark" ? "light" : "dark"),
    onOpenPalette: () => setPaletteOpen(true),
    onNewContextual: handleContextualNew,
  });

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-muted/20">
        <div className="flex flex-col items-center gap-3">
          <div className="relative">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-lg shadow-primary/30">
              <Clapperboard className="h-6 w-6" />
            </div>
            <Loader2 className="absolute -right-1 -top-1 h-4 w-4 animate-spin text-primary" />
          </div>
          <p className="text-sm text-muted-foreground">Loading workspace…</p>
        </div>
      </div>
    );
  }

  if (!user) return <LoginView />;

  const mainItems = navItems.filter((i) => i.group === "main");
  const adminItems = navItems.filter((i) => i.group === "admin");

  function NavList({ onNavigate }: { onNavigate?: () => void }) {
    return (
      <nav className="flex flex-col gap-0.5 px-3">
        <p className="px-3 pb-1.5 pt-3 text-[10px] font-semibold uppercase tracking-[0.08em] text-muted-foreground/70">
          Workspace
        </p>
        {mainItems.map((item) => (
          <NavButton key={item.id} item={item} active={view === item.id} onClick={() => { setView(item.id); onNavigate?.(); }} />
        ))}
        {adminItems.length > 0 && (
          <>
            <p className="px-3 pb-1.5 pt-5 text-[10px] font-semibold uppercase tracking-[0.08em] text-muted-foreground/70">
              Administration
            </p>
            {adminItems.map((item) => (
              <NavButton key={item.id} item={item} active={view === item.id} onClick={() => { setView(item.id); onNavigate?.(); }} />
            ))}
          </>
        )}
      </nav>
    );
  }

  function NavButton({
    item,
    active,
    onClick,
  }: {
    item: (typeof navItems)[number];
    active: boolean;
    onClick: () => void;
  }) {
    const Icon = item.icon;
    return (
      <button
        onClick={onClick}
        className={cn(
          "group relative flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-all duration-150",
          active
            ? "bg-primary/10 text-primary"
            : "text-muted-foreground hover:bg-accent hover:text-foreground"
        )}
        title={item.description}
      >
        {active && (
          <span className="absolute left-0 top-1/2 h-5 w-1 -translate-y-1/2 rounded-r-full bg-primary" />
        )}
        <Icon className={cn("h-4 w-4 shrink-0 transition-transform group-hover:scale-110", active && "text-primary")} />
        <span className="truncate">{item.label}</span>
      </button>
    );
  }

  const activeItem = navItems.find((i) => i.id === view);

  return (
    <div className="flex min-h-screen bg-muted/30">
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r bg-sidebar lg:flex">
        <div className="flex h-16 items-center gap-2.5 border-b px-5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-primary/80 text-primary-foreground shadow-sm shadow-primary/30">
            <Clapperboard className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold tracking-tight">NorthStar</p>
            <p className="truncate text-xs text-muted-foreground">Production Studio</p>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto py-1 scrollbar-thin">
          <NavList />
        </div>
        <div className="border-t p-3">
          <UserChip user={user} onLogout={logout} onSettings={() => setView("settings")} />
        </div>
      </aside>

      {/* Mobile sidebar */}
      <Sheet open={mobileNavOpen} onOpenChange={setMobileNavOpen}>
        <SheetContent side="left" className="w-72 p-0">
          <div className="flex h-16 items-center gap-2.5 border-b px-5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-primary/80 text-primary-foreground shadow-sm shadow-primary/30">
              <Clapperboard className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold">NorthStar</p>
              <p className="text-xs text-muted-foreground">Production Studio</p>
            </div>
          </div>
          <div className="flex-1 overflow-y-auto py-1 scrollbar-thin">
            <NavList onNavigate={() => setMobileNavOpen(false)} />
          </div>
          <div className="border-t p-3">
            <UserChip user={user} onLogout={logout} onSettings={() => setView("settings")} />
          </div>
        </SheetContent>
      </Sheet>

      {/* Main column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top bar */}
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b bg-background/80 px-4 backdrop-blur glass lg:px-6">
          {isMobile && (
            <Sheet open={mobileNavOpen} onOpenChange={setMobileNavOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="lg:hidden">
                  <Menu className="h-5 w-5" />
                </Button>
              </SheetTrigger>
            </Sheet>
          )}
          <div className="min-w-0">
            <h2 className="truncate text-sm font-semibold tracking-tight sm:text-base">
              {activeItem?.label ?? "Dashboard"}
            </h2>
            <p className="hidden truncate text-xs text-muted-foreground sm:block">
              {activeItem?.description}
            </p>
          </div>

          <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
            {/* Command palette trigger */}
            <button
              onClick={() => setPaletteOpen(true)}
              className="hidden items-center gap-2 rounded-lg border bg-muted/40 px-3 py-1.5 text-xs text-muted-foreground transition-colors hover:bg-accent hover:text-foreground sm:flex"
              title="Open command palette (Ctrl+K)"
            >
              <Search className="h-3.5 w-3.5" />
              <span>Search…</span>
              <kbd className="ml-2 inline-flex h-4 items-center gap-0.5 rounded border bg-background px-1 font-mono text-[10px] font-medium">
                <Command className="h-2.5 w-2.5" />K
              </kbd>
            </button>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setPaletteOpen(true)}
              className="sm:hidden"
              title="Search (Ctrl+K)"
            >
              <Search className="h-4 w-4" />
            </Button>

            <NotificationsBell onNavigate={navigateTo} />

            <Button
              variant="ghost"
              size="icon"
              onClick={() => setHelpOpen(true)}
              title="Keyboard shortcuts (?)"
            >
              <Keyboard className="h-4 w-4" />
            </Button>

            <Button
              variant="ghost"
              size="icon"
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              title="Toggle theme"
            >
              {mounted && theme === "dark" ? (
                <Sun className="h-4 w-4" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="gap-2 px-2">
                  <Avatar className="h-8 w-8 ring-2 ring-border">
                    <AvatarImage src={user.avatar ?? undefined} alt={user.name} />
                    <AvatarFallback className="bg-gradient-to-br from-primary/15 to-primary/5 text-primary text-xs font-semibold">
                      {user.name.slice(0, 2).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div className="hidden text-left sm:block">
                    <p className="text-sm font-medium leading-none">{user.name}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">{ROLE_LABELS[user.role]}</p>
                  </div>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel className="font-normal">
                  <div className="flex flex-col gap-1">
                    <p className="text-sm font-medium leading-none">{user.name}</p>
                    <p className="text-xs leading-none text-muted-foreground">{user.email}</p>
                    <div className="pt-1.5">
                      <RoleBadge role={user.role} />
                    </div>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => setView("settings")}>
                  <UserIcon className="mr-2 h-4 w-4" />
                  Account & Settings
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setPaletteOpen(true)}>
                  <Search className="mr-2 h-4 w-4" />
                  Quick search
                  <kbd className="ml-auto font-mono text-[10px] text-muted-foreground">⌘K</kbd>
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setHelpOpen(true)}>
                  <Keyboard className="mr-2 h-4 w-4" />
                  Keyboard shortcuts
                  <kbd className="ml-auto font-mono text-[10px] text-muted-foreground">?</kbd>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={async () => {
                    await logout();
                    toast.success("Signed out");
                  }}
                  className="text-destructive focus:text-destructive"
                >
                  <LogOut className="mr-2 h-4 w-4" />
                  Sign out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        {/* View content */}
        <main className="flex-1 px-4 py-5 lg:px-6 lg:py-6">
          <div className="mx-auto w-full max-w-7xl">
            <ViewRouter view={view} setView={setView} />
          </div>
        </main>

        {/* Footer */}
        <footer className="mt-auto border-t bg-background px-4 py-3 text-center text-xs text-muted-foreground lg:px-6">
          <span className="inline-flex items-center gap-1.5">
            <Clapperboard className="h-3.5 w-3.5 text-primary" />
            NorthStar — Media Production Asset Management · Demo build
          </span>
        </footer>
      </div>

      <CommandPalette
        open={paletteOpen}
        onOpenChange={setPaletteOpen}
        onNavigate={navigateTo}
        navItems={navItems}
      />

      <KeyboardShortcutsDialog open={helpOpen} onOpenChange={setHelpOpen} />
    </div>
  );
}

function UserChip({
  user,
  onLogout,
  onSettings,
}: {
  user: { name: string; email: string; role: string; avatar: string | null };
  onLogout: () => Promise<void>;
  onSettings: () => void;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button className="group flex w-full items-center gap-2.5 rounded-xl border bg-card p-2 text-left transition-all hover:border-primary/30 hover:bg-accent hover:shadow-sm">
          <Avatar className="h-9 w-9 shrink-0 ring-2 ring-border transition-shadow group-hover:ring-primary/20">
            <AvatarImage src={user.avatar ?? undefined} alt={user.name} />
            <AvatarFallback className="bg-gradient-to-br from-primary/15 to-primary/5 text-primary text-xs font-semibold">
              {user.name.slice(0, 2).toUpperCase()}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-foreground">{user.name}</p>
            <p className="truncate text-xs text-muted-foreground">{user.email}</p>
          </div>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-56">
        <div className="px-2 py-1.5">
          <RoleBadge role={user.role} />
        </div>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={onSettings}>
          <UserIcon className="mr-2 h-4 w-4" />
          Settings
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={async () => {
            await onLogout();
            toast.success("Signed out");
          }}
          className="text-destructive focus:text-destructive"
        >
          <LogOut className="mr-2 h-4 w-4" />
          Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function ViewRouter({
  view,
  setView,
}: {
  view: ViewId;
  setView: (v: ViewId) => void;
}) {
  switch (view) {
    case "dashboard":
      return <DashboardView onNavigate={setView} />;
    case "projects":
      return <ProjectsView onNavigate={setView} />;
    case "workflow":
      return <WorkflowView />;
    case "assets":
      return <AssetsView />;
    case "performers":
      return <PerformersView />;
    case "approvals":
      return <ApprovalsView />;
    case "rights":
      return <RightsView />;
    case "reports":
      return <ReportsView />;
    case "users":
      return <UsersView />;
    case "activity":
      return <ActivityView />;
    case "settings":
      return <SettingsView />;
    default:
      return <DashboardView onNavigate={setView} />;
  }
}
