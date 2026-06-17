"use client";

import { useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Clapperboard, Loader2, LockKeyhole, Mail, ShieldCheck } from "lucide-react";
import { toast } from "sonner";

const DEMO_ACCOUNTS = [
  { email: "admin@mpam.dev", password: "admin123", role: "Admin", desc: "Full access" },
  { email: "maya@mpam.dev", password: "password123", role: "Internal", desc: "Producer" },
  { email: "reviewer@mpam.dev", password: "password123", role: "Reviewer", desc: "Legal reviewer" },
  { email: "performer@mpam.dev", password: "password123", role: "Performer", desc: "Talent view" },
];

export function LoginView() {
  const { login } = useAuth();
  const [email, setEmail] = useState("admin@mpam.dev");
  const [password, setPassword] = useState("admin123");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const user = await login(email, password);
      toast.success(`Welcome back, ${user.name}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Login failed");
    } finally {
      setLoading(false);
    }
  }

  function quickFill(acct: (typeof DEMO_ACCOUNTS)[number]) {
    setEmail(acct.email);
    setPassword(acct.password);
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-grid p-4">
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-violet-50/60 via-transparent to-transparent dark:from-violet-950/30" />
      <div className="relative grid w-full max-w-5xl gap-8 lg:grid-cols-2 lg:items-center">
        {/* Brand panel */}
        <div className="hidden flex-col gap-6 lg:flex">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-lg shadow-primary/30">
              <Clapperboard className="h-6 w-6" />
            </div>
            <div>
              <p className="text-lg font-semibold tracking-tight">NorthStar</p>
              <p className="text-sm text-muted-foreground">Media Production Asset Management</p>
            </div>
          </div>
          <div className="space-y-4">
            <h1 className="text-3xl font-bold leading-tight tracking-tight">
              Manage productions, talent approvals &amp; rights — in one place.
            </h1>
            <p className="text-muted-foreground">
              Centralize AI &amp; media production assets, scene/shot workflows, performer profiles,
              approval requests, and structured rights records. Role-based access for your whole team.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {[
              { icon: ShieldCheck, label: "Role-based access", desc: "Admin, Internal, Reviewer, Performer" },
              { icon: Clapperboard, label: "Workflow boards", desc: "Scenes, shots & items" },
            ].map((f) => (
              <div key={f.label} className="rounded-xl border bg-card p-3">
                <f.icon className="mb-2 h-5 w-5 text-primary" />
                <p className="text-sm font-medium">{f.label}</p>
                <p className="text-xs text-muted-foreground">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Login card */}
        <Card className="border-border/60 shadow-xl">
          <CardHeader className="space-y-1">
            <div className="mb-2 flex items-center gap-2 lg:hidden">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                <Clapperboard className="h-5 w-5" />
              </div>
              <span className="font-semibold">NorthStar</span>
            </div>
            <CardTitle className="text-2xl">Sign in</CardTitle>
            <CardDescription>Enter your credentials to access the workspace.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@studio.com"
                    className="pl-9"
                    autoComplete="email"
                    required
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <div className="relative">
                  <LockKeyhole className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="pl-9"
                    autoComplete="current-password"
                    required
                  />
                </div>
              </div>
              <Button type="submit" className="w-full" disabled={loading}>
                {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Sign in
              </Button>
            </form>

            <div className="mt-6">
              <div className="mb-2 flex items-center gap-2 text-xs text-muted-foreground">
                <div className="h-px flex-1 bg-border" />
                <span>Demo accounts — click to fill</span>
                <div className="h-px flex-1 bg-border" />
              </div>
              <div className="grid grid-cols-2 gap-2">
                {DEMO_ACCOUNTS.map((a) => (
                  <button
                    key={a.email}
                    type="button"
                    onClick={() => quickFill(a)}
                    className="rounded-lg border bg-card p-2 text-left text-xs transition-colors hover:border-primary/50 hover:bg-accent"
                  >
                    <p className="font-medium">{a.role}</p>
                    <p className="text-muted-foreground">{a.desc}</p>
                  </button>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
