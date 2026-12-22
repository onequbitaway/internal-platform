// Create a feature or an integration from the template in tooling/generators/templates.
// Usage: bun tooling/generators/new.ts <feature|integration> <id>
import { mkdir, readdir, stat } from "node:fs/promises";
import path from "node:path";

const [kind, id] = process.argv.slice(2);
if ((kind !== "feature" && kind !== "integration") || !id || !/^[a-z][a-z0-9-]*$/.test(id)) {
  console.error(
    "Usage: mise run new:feature <id>  |  mise run new:integration <id>   (id: lowercase, a-z 0-9 -)",
  );
  process.exit(2);
}

const pascal = id.replace(/(^|-)([a-z0-9])/g, (_, __, c: string) => c.toUpperCase());
const camel = pascal.charAt(0).toLowerCase() + pascal.slice(1);
const snake = id.replaceAll("-", "_");
const title = id
  .split("-")
  .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
  .join(" ");
const fill = (s: string) =>
  s
    .replaceAll("__id__", id)
    .replaceAll("__Pascal__", pascal)
    .replaceAll("__camel__", camel)
    .replaceAll("__snake__", snake)
    .replaceAll("__Title__", title)
    .replaceAll("__SNAKE__", snake.toUpperCase());

const root = path.resolve(import.meta.dir, "../..");
const templateDir = path.join(import.meta.dir, "templates", kind);
const targetDir = path.join(root, "src", kind === "feature" ? "features" : "integrations", id);

if (await stat(targetDir).catch(() => null)) {
  console.error(`${path.relative(root, targetDir)} exists. Stop.`);
  process.exit(1);
}

async function copy(from: string, to: string) {
  await mkdir(to, { recursive: true });
  for (const entry of await readdir(from, { withFileTypes: true })) {
    const src = path.join(from, entry.name);
    const dest = path.join(to, fill(entry.name.replace(/\.tpl$/, "")));
    if (entry.isDirectory()) await copy(src, dest);
    else await Bun.write(dest, fill(await Bun.file(src).text()));
  }
}
await copy(templateDir, targetDir);

// Add one line to the end of the registry list.
const registryFile = path.join(
  root,
  "src",
  kind === "feature" ? "features" : "integrations",
  "index.ts",
);
const exportName = kind === "feature" ? `${camel}Feature` : `${camel}Integration`;
const importFrom = kind === "feature" ? `./${id}/manifest` : `./${id}`;
let registry = await Bun.file(registryFile).text();
registry = registry.replace(
  /^(import type .*\n)/m,
  `$1import { ${exportName} } from "${importFrom}";\n`,
);
if (!/= \[\n/.test(registry)) {
  throw new Error(`${registryFile} must have its list on separate lines, one entry per line`);
}
registry = registry.replace(/(= \[\n(?:.*\n)*?)(\];)/, `$1  ${exportName},\n$2`);
await Bun.write(registryFile, registry);
Bun.spawnSync(["bunx", "biome", "check", "--write", targetDir, registryFile], {
  stdout: "ignore",
  stderr: "inherit",
});

console.log(`Created ${path.relative(root, targetDir)} and registered ${exportName}.`);
console.log(
  kind === "feature"
    ? "Next: edit schema.ts, then run `mise run db:generate` and `mise run db:migrate`. See .agents/skills/add-feature/SKILL.md."
    : "Next: implement client.ts and mock.ts. See .agents/skills/add-integration/SKILL.md.",
);
