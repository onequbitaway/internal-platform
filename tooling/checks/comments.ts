// Vale cannot scope TypeScript to comments. This script copies the comments of each
// source file to a Markdown file in .vale-comments/ and keeps the line numbers.
// Then it runs Vale on these files. Usage: bun tooling/checks/comments.ts [files...]
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { Glob } from "bun";

const OUT = ".vale-comments";

export function extractComments(source: string): string {
  const out: string[] = [];
  let inBlock = false;
  for (const line of source.split("\n")) {
    const t = line.trim();
    if (inBlock) {
      const end = t.indexOf("*/");
      out.push(clean(end >= 0 ? t.slice(0, end) : t));
      if (end >= 0) inBlock = false;
    } else if (t.startsWith("/*")) {
      const body = t.replace(/^\/\*+/, "");
      const end = body.indexOf("*/");
      out.push(clean(end >= 0 ? body.slice(0, end) : body));
      inBlock = end < 0;
    } else if (t.startsWith("//")) {
      out.push(t.replace(/^\/\/+/, "").trim());
    } else {
      out.push("");
    }
  }
  return out.join("\n");
}

function clean(s: string) {
  return s.replace(/^\*+/, "").trim();
}

if (import.meta.main) {
  const args = process.argv
    .slice(2)
    .filter((f) => /\.tsx?$/.test(f) && !f.includes("components/ui/"));
  const files =
    args.length > 0
      ? args
      : [...new Glob("{src,tooling}/**/*.{ts,tsx}").scanSync(".")].filter(
          (f) => !f.includes("components/ui/"),
        );
  rmSync(OUT, { recursive: true, force: true });
  const outs: string[] = [];
  for (const f of files) {
    const text = extractComments(readFileSync(f, "utf8"));
    if (!text.trim()) continue;
    const target = join(OUT, `${f}.md`);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, text);
    outs.push(target);
  }
  if (outs.length === 0) process.exit(0);
  const proc = Bun.spawnSync(["vale", "--config", ".vale.ini", ...outs], {
    stdout: "inherit",
    stderr: "inherit",
  });
  process.exit(proc.exitCode ?? 1);
}
