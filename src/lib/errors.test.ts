import { expect, it } from "vitest";
import { errorMessage } from "./errors";

it("explains the errors people run into", () => {
  expect(errorMessage(new TypeError("Failed to fetch"))).toMatch(/reach the server/);
  expect(errorMessage({ code: "PGRST202" })).toMatch(/latest migrations/);
  expect(errorMessage({ code: "invalid_credentials", message: "Invalid login credentials" })).toBe(
    "That email and password don't match.",
  );
  expect(errorMessage({ code: "P0001", message: "This form is closed." })).toBe(
    "This form is closed.",
  );
  expect(errorMessage(undefined)).toMatch(/went wrong/);
});
