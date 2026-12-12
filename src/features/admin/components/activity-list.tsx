import Link from "next/link";
import type { ActivityItem } from "../dashboard";

const when = (iso: string) => new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "UTC" });
const sourceLabel: Record<ActivityItem["source"], string> = { content: "Content", inquiry: "Inquiry", brand: "Brand" };

/** A plain list of recent changes, newest first, each linking to where it happened. */
export function ActivityList({ items, missing }: { items: ActivityItem[]; missing: string[] }) {
  return (
    <div className="flex flex-col gap-3">
      {missing.length ? (
        <p className="type-body-sm text-ink-muted">
          Not shown: {missing.join(", ")} (apply the database migrations with npm run db:push to record it).
        </p>
      ) : null}
      {items.length === 0 ? (
        <p className="type-body-sm text-ink-secondary">Nothing has happened yet. Changes appear here as they are made.</p>
      ) : (
        <ol className="flex flex-col" data-activity>
          {items.map((item, i) => (
            <li key={`${item.at}-${i}`} className="flex gap-4 border-t border-line py-3 last:border-b">
              <time dateTime={item.at} className="type-meta w-28 shrink-0 pt-0.5 text-ink-muted">
                {when(item.at)} UTC
              </time>
              <div className="flex min-w-0 flex-col gap-0.5">
                <p className="type-body-sm">
                  <span className="type-meta mr-2 text-champagne">{sourceLabel[item.source]}</span>
                  {item.href ? (
                    <Link href={item.href} className="underline-offset-4 hover:underline">
                      {item.text}
                    </Link>
                  ) : (
                    item.text
                  )}
                </p>
                {item.detail ? <p className="type-meta truncate text-ink-muted">{item.detail}</p> : null}
              </div>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
