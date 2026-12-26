import { memberName, type Member } from "@/data/team";
import { cn } from "@/lib/utils";

const initials = (name: string) => {
  const words = name
    .split("@")[0]
    .split(/[\s._-]+/)
    .filter(Boolean);
  const [first = "?"] = words;
  const last = words.length > 1 ? words[words.length - 1] : "";
  return ([...first][0] + ([...last][0] ?? "")).toUpperCase();
};

/** Someone's initials. Put their name next to it, or set `named` where there's no room. */
export function Avatar({
  member,
  named,
  className,
}: {
  member: Pick<Member, "name" | "email"> | undefined;
  named?: boolean;
  className?: string;
}) {
  const name = member ? memberName(member) : "Someone who left";
  return (
    <span
      title={named ? name : undefined}
      className={cn(
        "flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-secondary text-xs font-medium text-secondary-foreground",
        className,
      )}
    >
      <span aria-hidden>{member ? initials(name) : "–"}</span>
      {named && <span className="sr-only">{name}</span>}
    </span>
  );
}
