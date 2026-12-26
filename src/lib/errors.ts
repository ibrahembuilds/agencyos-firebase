interface ErrorLike {
  code?: string;
  message?: string;
}

const asErrorLike = (error: unknown): ErrorLike =>
  typeof error === "object" && error !== null ? (error as ErrorLike) : {};

export const errorCode = (error: unknown) => asErrorLike(error).code;

/** The browser could not complete the request at all. */
export const isNetworkError = (error: unknown) =>
  /failed to fetch|networkerror|load failed|fetch failed/i.test(asErrorLike(error).message ?? "");

/** A database function or table that the app needs does not exist yet. */
export const isMissingMigration = (error: unknown) =>
  ["PGRST202", "PGRST205", "42P01", "42883"].includes(errorCode(error) ?? "");

/** By the code from Postgres or Supabase Auth. */
const MESSAGES: Record<string, string | undefined> = {
  "42501": "You don't have access to do that.",
  "23505": "That already exists.",
  invalid_credentials: "That email and password don't match.",
  email_not_confirmed: "Confirm your email first, with the link we sent you.",
  same_password: "That's already your password. Choose another one.",
};

/** Text that is safe and useful to show to the person using the app. */
export function errorMessage(error: unknown): string {
  if (isNetworkError(error)) return "Can't reach the server. Check your connection and try again.";
  if (isMissingMigration(error)) return "The database is out of date. Apply the latest migrations.";
  const known = MESSAGES[errorCode(error) ?? ""];
  if (known) return known;
  return asErrorLike(error).message || "Something went wrong. Please try again.";
}
