import { expect, it } from "vitest";
import { uuid, webUrl } from "./browser";

it("makes valid version 4 UUIDs", () => {
  expect(uuid()).toMatch(/^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/);
  expect(uuid()).not.toBe(uuid());
});

it("only links to web addresses", () => {
  expect(webUrl("example.com/a")).toBe("https://example.com/a");
  expect(webUrl("http://example.com")).toBe("http://example.com/");
  expect(webUrl("javascript:alert(1)")).toBeNull();
  expect(webUrl(" JavaScript:alert(1)")).toBeNull();
  expect(webUrl("")).toBeNull();
  expect(webUrl(null)).toBeNull();
});
