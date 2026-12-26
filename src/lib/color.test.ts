import { expect, it } from "vitest";
import { hexToHsl, readableTextOn } from "./color";

it("converts hex colors for the stylesheet", () => {
  expect(hexToHsl("#ff0000")).toBe("0.0 100.0% 50.0%");
  expect(hexToHsl("#6657E8")).toBe("246.2 75.9% 62.5%");
  expect(hexToHsl("#ffffff")).toBe("0.0 0.0% 100.0%");
  expect(hexToHsl("red")).toBeNull();
});

it("picks text that can be read on the color", () => {
  expect(readableTextOn("#6657E8")).toBe("#ffffff");
  expect(readableTextOn("#0F172A")).toBe("#ffffff");
  expect(readableTextOn("#FACC15")).toBe("#0b0d17");
  expect(readableTextOn("#ffffff")).toBe("#0b0d17");
});
