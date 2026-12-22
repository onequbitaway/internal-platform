import { Glob } from "bun";
import { checkImport } from "./boundaries-rules";

const IMPORT_RE =
  /(?:import|export)\s[^'"]*?from\s*["']([^"']+)["']|import\(\s*["']([^"']+)["']\s*\)|import\s+["']([^"']+)["']/g;

const errors: string[] = [];
for await (const file of new Glob("src/**/*.{ts,tsx}").scan(".")) {
  const source = await Bun.file(file).text();
  for (const m of source.matchAll(IMPORT_RE)) {
    const spec = m[1] ?? m[2] ?? m[3];
    if (!spec) continue;
    const error = checkImport(file, spec);
    if (error) errors.push(error);
  }
}

if (errors.length) {
  console.error(`Import-boundary check failed (${errors.length}):\n${errors.join("\n")}`);
  console.error("Move shared code up to src/components or src/platform. See AGENTS.md.");
  process.exit(1);
}
console.log("Import-boundary check passed.");
