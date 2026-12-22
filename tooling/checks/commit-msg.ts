// Check a commit message: Conventional Commits format, then Vale STE on the text.
import { $ } from "bun";

const file = process.argv[2];
if (!file) {
  console.error("Usage: bun tooling/checks/commit-msg.ts <commit message file>");
  process.exit(2);
}
const message = (await Bun.file(file).text())
  .split("\n")
  .filter((l) => !l.startsWith("#"))
  .join("\n")
  .trim();
const subject = message.split("\n")[0] ?? "";

if (/^(Merge|Revert|fixup!|squash!)/.test(subject)) process.exit(0);

const TYPES = "feat|fix|docs|style|refactor|perf|test|build|ci|chore|revert";
const re = new RegExp(`^(${TYPES})(\\([a-z0-9-]+\\))?!?: [a-z].{0,70}$`);
if (!re.test(subject)) {
  console.error(`Bad commit subject: "${subject}"`);
  console.error(
    `Use: <type>(<scope>): <summary in lowercase, 72 characters or less>. Types: ${TYPES}`,
  );
  process.exit(1);
}

// Vale reads the message as Markdown. The subject prefix is removed so that "feat(x):" is not checked.
const prose = message.replace(/^[^:]+:\s*/, "");
const vale = await $`vale --ext=.md ${prose}`.nothrow();
process.exit(vale.exitCode);
