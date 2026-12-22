import { describe, test } from "bun:test";

describe("approvals engine", () => {
  test.todo("1 approver below the threshold, 2 at or above it");
  test.todo("maker-checker: the requester can not approve");
  test.todo("an approver can decide one time only");
  test.todo("agents can never decide");
  test.todo("one rejection rejects the request");
});
