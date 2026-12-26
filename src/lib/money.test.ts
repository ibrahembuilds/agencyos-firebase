import { expect, it } from "vitest";
import { formatMoney, formatMoneyRange, parseAmount } from "./money";

it("shows cents only when there are any", () => {
  expect(formatMoney(1200)).toBe("$1,200");
  expect(formatMoney(1200.5)).toBe("$1,200.50");
  expect(formatMoney(0, "EUR")).toBe("€0");
  expect(formatMoney(500, "JPY")).toBe("¥500");
});

it("describes a price range", () => {
  expect(formatMoneyRange(100, 200)).toBe("$100 – $200");
  expect(formatMoneyRange(100, null)).toBe("From $100");
  expect(formatMoneyRange(null, 200)).toBe("Up to $200");
  expect(formatMoneyRange(0, 0)).toBeNull();
});

it("tells an empty amount from zero", () => {
  expect(parseAmount(" ")).toBeNull();
  expect(parseAmount("0")).toBe(0);
  expect(parseAmount("12.5")).toBe(12.5);
});
