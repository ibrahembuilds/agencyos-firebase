import { expect, it } from "vitest";
import { fromDrafts, lineItemTotal, proposalEmail, readLineItems } from "./proposals";

it("adds up without rounding errors", () => {
  const items = [0.1, 0.2, 19.99].map((price, id) => ({ id: String(id), description: "", price }));
  expect(lineItemTotal(items)).toBe(20.29);
});

it("reads items that were saved without a price", () => {
  expect(readLineItems([{ id: "1", description: "Design", price: null }])).toEqual([
    { id: "1", description: "Design", price: 0 },
  ]);
  expect(readLineItems(null)).toEqual([]);
});

it("leaves out empty rows", () => {
  const drafts = [
    { id: "1", description: " Design ", price: "99.50" },
    { id: "2", description: "", price: "" },
  ];
  expect(fromDrafts(drafts)).toEqual([{ id: "1", description: "Design", price: 99.5 }]);
});

it("writes an email that mail apps read correctly", () => {
  const url = proposalEmail({
    recipient: "lee+work@example.com",
    title: "Design & build",
    introduction: "Hello\nLee",
    total: "$100",
    paymentLink: null,
  });
  expect(url).toMatch(/^mailto:lee%2Bwork%40example\.com\?subject=Design%20%26%20build&body=/);
  expect(decodeURIComponent(url)).toContain("Hello\nLee\n\nProposal total: $100\n\nPlease reply");
});
