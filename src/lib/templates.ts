/** Replaces placeholders such as [Client Name] and leaves unknown ones for editing. */
export function fillTemplate(content: string, values: Record<string, string | null | undefined>) {
  return content.replace(/\[([^\]]+)\]/g, (placeholder, name: string) => {
    return values[name.trim().toLowerCase()] || placeholder;
  });
}
