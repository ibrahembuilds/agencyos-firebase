export interface Confirmation {
  /** The question, such as "Delete the project Acme site?". */
  title: string;
  consequence: string;
  /** What the button that goes ahead says. */
  action: string;
}

/** A question about deleting something, which is always final. */
export const deletion = (what: string, consequence = ""): Confirmation => ({
  title: `Delete ${what}?`,
  consequence: `${consequence} This can't be undone.`.trim(),
  action: "Delete",
});
