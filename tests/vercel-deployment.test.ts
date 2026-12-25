import { test, expect } from "bun:test";
import { readFile } from "node:fs/promises";

test("Vercel serves the Vite build and routes application requests through Hono", async () => {
  const config = JSON.parse(await readFile("vercel.json", "utf8"));
  expect(config.buildCommand).toBe("bun run build");
  expect(config.outputDirectory).toBe("dist");
  expect(config.rewrites).toContainEqual({ source: "/(.*)", destination: "/api/index" });
  expect(config.functions["api/index.ts"].includeFiles).toEqual(
    expect.arrayContaining(["bootstrap/**", "cli/**", "dist/**"]),
  );
});

test("Vercel entrypoint validates secrets before loading the database-backed app", async () => {
  const entry = await readFile("api/index.ts", "utf8");
  expect(entry.indexOf("loadRuntimeSecrets()")).toBeLessThan(entry.indexOf('await import("../src/server/app")'));
  expect(entry).toContain("DATABASE_URL");
  expect(entry).toContain("SKILLBOX_ADMIN_TOKEN");
  expect(entry).not.toContain("migrate()");
});

test("the Vercel app path does not depend on Bun-only APIs", async () => {
  const [app, db] = await Promise.all([readFile("src/server/app.ts", "utf8"), readFile("src/server/db.ts", "utf8")]);
  expect(app).not.toContain("hono/bun");
  expect(app).not.toContain("Bun.file");
  expect(db).not.toContain("Bun.hash");
});
