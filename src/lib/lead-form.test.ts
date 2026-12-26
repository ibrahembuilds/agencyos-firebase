import { describe, expect, it } from "vitest";
import { formProblem, readFields, toLead, type FieldType, type FormField } from "./lead-form";

const field = (type: FieldType, label: string, more: Partial<FormField> = {}): FormField => ({
  id: label,
  type,
  label,
  required: false,
  ...more,
});

describe("toLead", () => {
  it("fills the columns of a lead", () => {
    const fields = [
      field("text", "Full name"),
      field("email", "Email"),
      field("phone", "Phone"),
      field("text", "Company name"),
      field("textarea", "Message"),
    ];
    const answers = {
      "Full name": " Lee Lead ",
      Email: "lee@example.com",
      Phone: "555-0100",
      "Company name": "Leeward",
      Message: "Hello",
    };
    expect(toLead(fields, answers)).toEqual({
      name: "Lee Lead",
      email: "lee@example.com",
      phone: "555-0100",
      company: "Leeward",
      message: "Hello",
      customData: {},
    });
  });

  it("joins a first and last name", () => {
    const fields = [
      field("text", "First name"),
      field("text", "Last name"),
      field("email", "Email"),
    ];
    const answers = { "First name": "Lee", "Last name": "Lead", Email: "lee@example.com" };
    expect(toLead(fields, answers).name).toBe("Lee Lead");
  });

  it("keeps every other answer under its question", () => {
    const fields = [
      field("email", "Email"),
      field("select", "Budget"),
      field("checkbox", "Newsletter"),
      field("checkbox", "Terms"),
      { ...field("text", "Note"), id: "a" },
      { ...field("text", "Note"), id: "b" },
    ];
    const answers = {
      Email: "lee@example.com",
      Budget: "Small",
      Newsletter: false,
      Terms: true,
      a: "One",
      b: "Two",
    };
    expect(toLead(fields, answers).customData).toEqual({
      Budget: "Small",
      Terms: "Yes",
      Note: "One",
      "Note (2)": "Two",
    });
  });

  it("uses the email address when no name was asked for", () => {
    const lead = toLead([field("email", "Email")], { Email: "lee@example.com" });
    expect(lead.name).toBe("lee@example.com");
  });
});

describe("formProblem", () => {
  const email = field("email", "Email", { required: true });

  it("accepts a form that people can be reached through", () => {
    expect(formProblem("Contact", [email])).toBeNull();
  });

  it("explains what is missing", () => {
    expect(formProblem(" ", [email])).toMatch(/title/);
    expect(formProblem("Contact", [field("email", "Email")])).toMatch(/required email/);
    expect(formProblem("Contact", [email, field("text", " ")])).toMatch(/label/);
    expect(formProblem("Contact", [email, field("select", "Size", { options: [" "] })])).toMatch(
      /option to "Size"/,
    );
  });
});

describe("readFields", () => {
  it("drops what can't be shown, and cleans up options", () => {
    const stored = [
      { id: "1", type: "select", label: "Size", required: true, options: ["S", " S ", "", "M"] },
      { id: "2", type: "file", label: "Upload", required: true },
      null,
    ];
    expect(readFields(stored)).toEqual([{ ...stored[0], options: ["S", "M"] }]);
    expect(readFields("nonsense")).toEqual([]);
  });
});
