---

name: ste100-writing
description: Write Markdown, code comments, commit messages and PR descriptions in ASD-STE100 style, and check them with Vale. Use it before each commit and PR.
---

# Write in STE100 style

Write all prose in ASD-STE100 (Simplified Technical English) style. This includes Markdown, code comments, commit messages and PR descriptions. Vale checks the text with the `STE` style. Vale is an approximation of STE100, not a certification.

## Rules

- A step has 20 words or fewer. A descriptive sentence has 25 words or fewer.
- A paragraph has six sentences or fewer.
- Write one instruction in each step.
- Write a step as a command: "Run the tests", not "You should run the tests".
- Use the active voice.
- Use "can", "must" and "will". Do not use "may", "should" or "could".
- Do not use contractions or semicolons.
- Use American spelling.
- Use an article before a noun: "Remove the file", not "Remove file".
- Use three nouns in a row or fewer.
- Use the same word for the same thing each time.
- A note gives information only. Put each instruction in a step.

## Run Vale

1. Run `mise run lint` to check all Markdown and code comments.
2. To check one file, run `vale <file>`.
3. To check the comments of one code file, run `bun tooling/checks/comments.ts <file>`.
4. To check a PR description, save it in a file such as `/tmp/pr-body.md`. Then run `vale /tmp/pr-body.md`.
5. Fix each error. Then run Vale again.

The commit-msg hook checks each commit message with Vale. CI checks the PR description.

## Project words

Vale accepts the technical words in `tooling/vale/styles/config/vocabularies/Platform/accept.txt`. Add a product name or a technical term there, one word on each line. Do not add a word to hide a style error.

Vale skips text between `<!-- vale off -->` and `<!-- vale on -->`. Use this only for text that a tool writes.
