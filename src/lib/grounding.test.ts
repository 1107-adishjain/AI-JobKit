import { isGrounded, numbersAreBacked } from "./grounding";

const RESUME = `Backend Intern, PayLane
- Built payment provider integrations in Node.js with request signing and idempotent retries.
- Wrote 40+ unit tests for the settlement service using Jest.`;

describe("isGrounded", () => {
  test("accepts a line copied word for word", () => {
    expect(isGrounded("Wrote 40+ unit tests for the settlement service using Jest.", RESUME)).toBe(true);
  });

  test("accepts small wording and punctuation changes", () => {
    expect(isGrounded("built payment provider integrations in node.js with request signing", RESUME)).toBe(true);
  });

  test("rejects a claim that is not in the resume", () => {
    expect(isGrounded("Led a team of 5 engineers building Kubernetes operators", RESUME)).toBe(false);
  });

  test("rejects an empty or tiny source", () => {
    expect(isGrounded("", RESUME)).toBe(false);
    expect(isGrounded("Go", RESUME)).toBe(false);
  });
});

describe("numbersAreBacked", () => {
  test("passes when every number in the bullet is in its source", () => {
    expect(numbersAreBacked("Wrote 40+ Jest tests", "Wrote 40+ unit tests")).toBe(true);
  });

  test("fails when the bullet adds a number the source doesn't have", () => {
    expect(numbersAreBacked("Cut latency by 82%", "Improved latency")).toBe(false);
  });

  test("passes when the bullet has no numbers", () => {
    expect(numbersAreBacked("Built integrations", "Built 3 integrations")).toBe(true);
  });
});
