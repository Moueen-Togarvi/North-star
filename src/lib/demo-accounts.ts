/**
 * One-click demo sign-in. Setting NEXT_PUBLIC_DEMO_PASSWORD shows the role
 * buttons on the login page and opens these accounts. Without it the buttons
 * disappear and the accounts are refused. The password is public by design.
 */
export const DEMO_PASSWORD = process.env.NEXT_PUBLIC_DEMO_PASSWORD ?? "";

export const DEMO_ACCOUNTS = [
  { label: "Admin", email: "admin@demo.local", name: "Studio Admin", role: "ADMIN", title: "Operations Lead" },
  { label: "Internal", email: "internal@demo.local", name: "Maya Chen", role: "INTERNAL", title: "Producer" },
  { label: "Reviewer", email: "reviewer@demo.local", name: "Jordan Blake", role: "REVIEWER", title: "Legal Reviewer" },
  { label: "Performer", email: "performer@demo.local", name: "Aria Nakamura", role: "PERFORMER", title: "Lead Performer" },
] as const;
