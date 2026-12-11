/** First focusable element on every page. Target: <main id="main-content">. */
export function SkipLink() {
  return (
    <a
      href="#main-content"
      className="type-body-sm fixed top-3 left-3 z-(--z-toast) -translate-y-20 rounded-full bg-action px-5 py-3 font-medium text-action-ink focus-visible:shadow-lg transition-transform duration-(--duration-fast) focus-visible:translate-y-0"
    >
      Skip to content
    </a>
  );
}
