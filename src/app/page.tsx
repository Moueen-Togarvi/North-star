import { AppShell } from "@/components/app-shell";
import { AuthProvider } from "@/hooks/use-auth";

export default function Home() {
  return (
    <AuthProvider>
      <AppShell />
    </AuthProvider>
  );
}
