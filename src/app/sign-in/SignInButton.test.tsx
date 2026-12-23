import { describe, expect, test } from "bun:test";
import { renderToString } from "react-dom/server";
import { SignInButton } from "./SignInButton";

describe("SignInButton", () => {
  // Regression: a click before hydration did not start the sign-in.
  test("the server HTML disables the button until hydration", () => {
    expect(renderToString(<SignInButton />)).toMatch(/<button[^>]*disabled=""/);
  });
});
