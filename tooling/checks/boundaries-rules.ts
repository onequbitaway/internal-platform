import path from "node:path";

export type Area =
  | { kind: "feature"; name: string }
  | { kind: "integration"; name: string }
  | { kind: "platform" }
  | { kind: "components" }
  | { kind: "lib" }
  | { kind: "app" }
  | { kind: "registry" }
  | { kind: "other" };

/** Find the area of a path relative to the repository root, for example "src/features/refunds/actions.ts". */
export function areaOf(file: string): Area {
  const p = file.split(path.sep).join("/");
  if (p === "src/features/index.ts" || p === "src/integrations/index.ts")
    return { kind: "registry" };
  let m = p.match(/^src\/features\/([^/]+)\//);
  if (m?.[1]) return { kind: "feature", name: m[1] };
  m = p.match(/^src\/integrations\/([^/]+)\//);
  if (m?.[1]) return { kind: "integration", name: m[1] };
  if (p.startsWith("src/platform/")) return { kind: "platform" };
  if (p.startsWith("src/components/")) return { kind: "components" };
  if (p.startsWith("src/lib/")) return { kind: "lib" };
  if (p.startsWith("src/app/")) return { kind: "app" };
  return { kind: "other" };
}

/** Resolve an import to a repository path, or null for a package import. */
export function resolveImport(fromFile: string, spec: string): string | null {
  if (spec.startsWith("@/")) return `src/${spec.slice(2)}/`;
  if (spec.startsWith("."))
    return `${path.posix.normalize(path.posix.join(path.posix.dirname(fromFile), spec))}/`;
  return null;
}

/** Return an error message when the import breaks a rule, or null when it is allowed. */
export function checkImport(fromFile: string, spec: string): string | null {
  const target = resolveImport(fromFile, spec);
  if (!target) return null;
  const from = areaOf(fromFile);
  const to = areaOf(target);
  const allowed = (() => {
    switch (from.kind) {
      case "feature":
        if (to.kind === "feature") return to.name === from.name;
        return ["platform", "components", "integrations", "integration", "lib"].includes(to.kind);
      case "integration":
        if (to.kind === "integration") return to.name === from.name;
        return to.kind === "platform";
      case "platform":
        return to.kind === "platform" || to.kind === "lib";
      case "components":
        return ["components", "platform", "lib"].includes(to.kind);
      case "lib":
        return to.kind === "lib";
      default:
        return true;
    }
  })();
  if (allowed) return null;
  const name = (a: Area) => ("name" in a ? `${a.kind} "${a.name}"` : a.kind);
  return `${fromFile}: ${name(from)} must not import ${name(to)} ("${spec}")`;
}
