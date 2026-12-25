import { loadRuntimeSecrets } from "../src/server/runtime-env";

loadRuntimeSecrets();

if (!process.env.DATABASE_URL)
  throw new Error("DATABASE_URL is required to run Skillbox migrations");

const { migrate, connection } = await import("../src/server/db");
try {
  await migrate();
  console.log("Skillbox database migrations completed.");
} finally {
  await connection.end();
}
