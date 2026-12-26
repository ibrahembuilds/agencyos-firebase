import { afterEach, describe, expect, it, vi } from "vitest";
import { formatDay, parseDay, toDay, today } from "./dates";

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

// Node applies changes to TZ right away, so each case runs in the zone it names.
describe.each(["America/Los_Angeles", "UTC", "Asia/Tokyo", "Pacific/Kiritimati"])(
  "days in %s",
  (zone) => {
    it("shows a stored day as that same day", () => {
      vi.stubEnv("TZ", zone);
      expect(formatDay("2026-03-01")).toBe("Mar 1, 2026");
      expect(toDay(parseDay("2026-12-31"))).toBe("2026-12-31");
    });
  },
);

it("takes today from the person's own clock, not from UTC", () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-03-01T03:00:00Z"));
  vi.stubEnv("TZ", "America/Los_Angeles");
  expect(today()).toBe("2026-02-28");
  vi.stubEnv("TZ", "Asia/Tokyo");
  expect(today()).toBe("2026-03-01");
});
