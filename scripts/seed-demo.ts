// Adds the sample studio once, when demo sign-in is on. Runs on every Vercel build.
import { db } from "../src/lib/db";
import { DEMO_PASSWORD } from "../src/lib/demo-accounts";
import { DEMO_SLUG, seedDemoData } from "../src/lib/seed";

async function main() {
  if (!DEMO_PASSWORD) return console.log("Demo sign-in is off, so nothing was seeded.");
  if (await db.workspace.findUnique({ where: { slug: DEMO_SLUG } })) {
    return console.log("The demo workspace already exists, so nothing was seeded.");
  }
  await seedDemoData();
  console.log("Demo workspace created.");
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
