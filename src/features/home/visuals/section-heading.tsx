import { cn } from "@/lib/utils";

interface SectionHeadingProps {
  id: string;
  heading: { text: string; accent: string | null };
  className?: string;
}

/** Homepage section title: bold statement, light-weight second phrase. */
export function SectionHeading({ id, heading, className }: SectionHeadingProps) {
  return (
    <h2 id={id} className={cn("home-title", className)}>
      {heading.text}
      {heading.accent ? (
        <>
          {" "}
          <span className="type-editorial">{heading.accent}</span>
        </>
      ) : null}
    </h2>
  );
}
