"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api, ApiError } from "@/lib/api-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Settings, User as UserIcon, Database, Sparkles, Loader2, Mail, Phone, Briefcase, CheckCircle2, Moon, Sun, Monitor } from "lucide-react";
import { PageHeader } from "@/components/shared";
import { RoleBadge } from "@/components/status-badges";
import { useTheme } from "next-themes";
import { useAuth } from "@/hooks/use-auth";
import { toast } from "sonner";

export function SettingsView() {
  const { user, refresh } = useAuth();
  const { theme, setTheme } = useTheme();
  const qc = useQueryClient();
  const [form, setForm] = useState({ name: user?.name ?? "", title: user?.title ?? "", phone: user?.phone ?? "", password: "" });
  const [saving, setSaving] = useState(false);

  const seedMutation = useMutation({
    mutationFn: () => api.post("/api/auth/seed"),
    onSuccess: () => {
      toast.success("Demo data seeded");
      qc.invalidateQueries();
    },
    onError: (e) => toast.error(e instanceof ApiError ? e.message : "Failed to seed"),
  });

  if (!user) return null;
  const isAdmin = user.role === "ADMIN";

  async function handleSave() {
    setSaving(true);
    try {
      await api.patch(`/api/users/${user!.id}`, {
        name: form.name,
        title: form.title,
        phone: form.phone,
        password: form.password || undefined,
      });
      toast.success("Profile updated");
      await refresh();
      setForm({ ...form, password: "" });
      qc.invalidateQueries({ queryKey: ["users"] });
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : "Failed to update");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Settings" description="Manage your profile, appearance and demo data." icon={Settings} />

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Profile */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base"><UserIcon className="h-4 w-4 text-primary" /> Profile</CardTitle>
            <CardDescription>Update your account details.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-4">
              <Avatar className="h-16 w-16">
                <AvatarImage src={user.avatar ?? undefined} />
                <AvatarFallback className="bg-primary/10 text-primary text-lg">{user.name.slice(0, 2).toUpperCase()}</AvatarFallback>
              </Avatar>
              <div>
                <p className="font-semibold">{user.name}</p>
                <p className="text-sm text-muted-foreground">{user.email}</p>
                <div className="mt-1.5"><RoleBadge role={user.role} /></div>
              </div>
            </div>
            <Separator />
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="s-name">Full name</Label>
                <Input id="s-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="s-title">Title</Label>
                <Input id="s-title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Producer" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="s-phone">Phone</Label>
                <Input id="s-phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+1-555-0100" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="s-pass">New password</Label>
                <Input id="s-pass" type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="Leave blank to keep" />
              </div>
            </div>
            <Button onClick={handleSave} disabled={saving}>
              {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Save changes
            </Button>
          </CardContent>
        </Card>

        {/* Appearance */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base"><Sparkles className="h-4 w-4 text-primary" /> Appearance</CardTitle>
            <CardDescription>Choose your theme.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {[
              { id: "light", label: "Light", icon: Sun },
              { id: "dark", label: "Dark", icon: Moon },
              { id: "system", label: "System", icon: Monitor },
            ].map((t) => (
              <button
                key={t.id}
                onClick={() => setTheme(t.id)}
                className={`flex w-full items-center gap-3 rounded-lg border p-2.5 text-left transition-colors ${theme === t.id ? "border-primary bg-primary/5" : "hover:bg-accent"}`}
              >
                <t.icon className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm font-medium">{t.label}</span>
                {theme === t.id && <CheckCircle2 className="ml-auto h-4 w-4 text-primary" />}
              </button>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Demo data (admin only) */}
      {isAdmin && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base"><Database className="h-4 w-4 text-primary" /> Demo Data</CardTitle>
            <CardDescription>Seed the workspace with a realistic sample production (NorthStar Studio · Aurora Brand Film).</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="rounded-lg border bg-muted/30 p-3 text-sm">
              <p className="font-medium">What gets created:</p>
              <ul className="mt-1.5 space-y-1 text-muted-foreground">
                <li>· 5 demo users (Admin, Producer, Post Supervisor, Reviewer, Performer)</li>
                <li>· 1 workspace with 1 project (Aurora — Brand Film Q4)</li>
                <li>· 3 scenes, 5 shots, 8 workflow items across statuses</li>
                <li>· 8 media assets (video, image, audio, document) with previews</li>
                <li>· 5 performers with profiles &amp; representative contacts</li>
                <li>· 4 approval requests + 4 rights records</li>
                <li>· Activity log entries</li>
              </ul>
            </div>
            <Button onClick={() => seedMutation.mutate()} disabled={seedMutation.isPending}>
              {seedMutation.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Database className="mr-2 h-4 w-4" />}
              {seedMutation.isPending ? "Seeding…" : "Seed demo data"}
            </Button>
            <p className="text-xs text-muted-foreground">
              Tip: demo accounts are <Badge variant="secondary" className="mx-1 text-[10px]">admin@mpam.dev / admin123</Badge>
              and <Badge variant="secondary" className="mx-1 text-[10px]">maya@mpam.dev / password123</Badge>
              (same password for other roles).
            </p>
          </CardContent>
        </Card>
      )}

      {/* About */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">About NorthStar</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 text-sm sm:grid-cols-2">
          <div className="flex items-center gap-2"><Briefcase className="h-4 w-4 text-muted-foreground" /><span className="text-muted-foreground">Version:</span> <span className="font-medium">1.0.0 (demo)</span></div>
          <div className="flex items-center gap-2"><Mail className="h-4 w-4 text-muted-foreground" /><span className="text-muted-foreground">Email:</span> <span className="font-medium">{user.email}</span></div>
          <div className="flex items-center gap-2"><Phone className="h-4 w-4 text-muted-foreground" /><span className="text-muted-foreground">Phone:</span> <span className="font-medium">{user.phone ?? "—"}</span></div>
          <div className="flex items-center gap-2"><UserIcon className="h-4 w-4 text-muted-foreground" /><span className="text-muted-foreground">Role:</span> <RoleBadge role={user.role} /></div>
        </CardContent>
      </Card>
    </div>
  );
}
