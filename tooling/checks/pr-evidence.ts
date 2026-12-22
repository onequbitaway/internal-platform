// CI check: the PR description must have the evidence that the changed files need.
// Usage: PR_BODY=... bun tooling/checks/pr-evidence.ts <base ref>
import { checkEvidence } from "./pr-evidence-rules";

const base = process.argv[2] ?? "origin/main";
const diff = Bun.spawnSync(["git", "diff", "-z", "--name-only", `${base}...HEAD`]);
if (diff.exitCode !== 0) {
  console.error(`git diff against ${base} failed: ${diff.stderr.toString()}`);
  process.exit(2);
}
const files = diff.stdout.toString().split("\0").filter(Boolean);
const errors = checkEvidence(files, process.env.PR_BODY ?? "");

if (errors.length > 0) {
  for (const e of errors) console.error(e);
  console.error("Read the Evidence section of CONTRIBUTING.md.");
  process.exit(1);
}
console.log(`PR evidence check passed (${files.length} changed files).`);
