import { loadRuntimeSecrets } from "../src/server/runtime-env";

loadRuntimeSecrets();

if (!process.env.DATABASE_URL)
  throw new Error("Set DATABASE_URL to your Supabase PostgreSQL connection string");
if (!process.env.SKILLBOX_ADMIN_TOKEN || process.env.SKILLBOX_ADMIN_TOKEN.length < 32)
  throw new Error("Set SKILLBOX_ADMIN_TOKEN to at least 32 random characters");

const { app } = await import("../src/server/app");

export default app;
