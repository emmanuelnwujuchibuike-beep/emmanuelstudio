import { PageTransition } from "@/components/animations/page-transition";

/** Re-mounts on each public navigation: the old page exits, the new one enters. */
export default function PublicTemplate({ children }: { children: React.ReactNode }) {
  return <PageTransition>{children}</PageTransition>;
}
