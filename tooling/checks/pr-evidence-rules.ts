// The evidence rule for a PR: a frontend change needs a screenshot, and a routing change needs a diagram.

const FRONTEND = [/^src\/.*\.(tsx|css)$/];

const ROUTING = [
  /^src\/proxy\.ts$/,
  /^src\/app\/.*\/route\.ts$/,
  /^src\/app\/registry\.ts$/,
  /^src\/features\/index\.ts$/,
  /^src\/integrations\/index\.ts$/,
  /^src\/features\/[^/]+\/manifest\.tsx?$/,
  /^src\/integrations\/[^/]+\/webhook\.ts$/,
  /^src\/platform\/features\//,
  /^src\/platform\/integrations\/webhooks\.ts$/,
  /^src\/platform\/mcp\//,
  /^infra\/terraform\/(alb|network)\.tf$/,
  /^docker-compose\.ya?ml$/,
];

const isTest = (file: string) => /\.test\.tsx?$/.test(file);

export function needsScreenshot(files: readonly string[]): string[] {
  return files.filter((f) => !isTest(f) && FRONTEND.some((r) => r.test(f)));
}

export function needsDiagram(files: readonly string[]): string[] {
  return files.filter((f) => !isTest(f) && ROUTING.some((r) => r.test(f)));
}

export function hasScreenshot(body: string): boolean {
  return /!\[[^\]]*\]\([^)\s]+\)|<img\s[^>]*src=/i.test(body);
}

export function hasDiagram(body: string): boolean {
  return /^\s*(```|~~~)\s*mermaid\b/im.test(body);
}

/** Return one message for each missing item of evidence. An empty list means that the PR passes. */
export function checkEvidence(files: readonly string[], body: string): string[] {
  const errors: string[] = [];
  const ui = needsScreenshot(files);
  if (ui.length > 0 && !hasScreenshot(body)) {
    errors.push(
      `This PR changes the frontend. Add a screenshot (1440x900) to the PR description. Files: ${ui.join(", ")}`,
    );
  }
  const routing = needsDiagram(files);
  if (routing.length > 0 && !hasDiagram(body)) {
    errors.push(
      `This PR changes routing. Add a Mermaid diagram (a mermaid code block) to the PR description. Files: ${routing.join(", ")}`,
    );
  }
  return errors;
}
