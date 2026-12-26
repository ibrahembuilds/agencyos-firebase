import { expect, it } from "vitest";
import { fillTemplate } from "./templates";

it("fills in what it knows and leaves the rest", () => {
  const text = "Dear [Client Name] of [Company], due [Date]";
  expect(fillTemplate(text, { "client name": "Lee", company: null })).toBe(
    "Dear Lee of [Company], due [Date]",
  );
});
