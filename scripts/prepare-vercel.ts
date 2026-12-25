import { cp, mkdir, rm } from "node:fs/promises";
import { join } from "node:path";

const destination = "vercel-assets";
await rm(destination, { recursive: true, force: true });
await mkdir(destination, { recursive: true });
for (const directory of ["bootstrap", "cli", "dist"]) {
  await cp(directory, join(destination, directory), { recursive: true });
}
console.log("Prepared runtime assets for the Vercel Function bundle.");
