import type { Json } from "./database.types";
import { uuid } from "./browser";

export interface LineItem {
  id: string;
  description: string;
  price: number;
}

/** Reads stored line items, including older ones that are missing a price or an id. */
export function readLineItems(value: Json): LineItem[] {
  if (!Array.isArray(value)) return [];
  return (value as unknown as Partial<LineItem>[]).map((item) => ({
    id: item.id || uuid(),
    description: item.description ?? "",
    price: Number(item.price) || 0,
  }));
}

/** Line items as typed: the price stays text, so that "0." can become "0.5". */
export type DraftItem = Omit<LineItem, "price"> & { price: string };

export const toDrafts = (items: LineItem[]): DraftItem[] =>
  items.map((item) => ({ ...item, price: item.price ? String(item.price) : "" }));

/** Leaves out rows that were never filled in. */
export const fromDrafts = (drafts: DraftItem[]): LineItem[] =>
  drafts
    .map((draft) => ({
      ...draft,
      description: draft.description.trim(),
      price: Number(draft.price) || 0,
    }))
    .filter((item) => item.description || item.price);

/** Adds up in cents, so that 0.1 + 0.2 is 0.3. */
export const lineItemTotal = (items: LineItem[]) =>
  items.reduce((cents, item) => cents + Math.round(item.price * 100), 0) / 100;

export function proposalEmail(proposal: {
  recipient: string;
  title: string;
  introduction: string;
  total: string;
  paymentLink: string | null;
}): string {
  const body = [
    proposal.introduction,
    `Proposal total: ${proposal.total}`,
    proposal.paymentLink && `Payment link: ${proposal.paymentLink}`,
    "Please reply to this email if you would like to approve or discuss the proposal.",
  ]
    .filter(Boolean)
    .join("\n\n");
  // Mail apps need %20 for spaces. URLSearchParams would write "+".
  const query = `subject=${encodeURIComponent(proposal.title)}&body=${encodeURIComponent(body)}`;
  return `mailto:${encodeURIComponent(proposal.recipient)}?${query}`;
}
