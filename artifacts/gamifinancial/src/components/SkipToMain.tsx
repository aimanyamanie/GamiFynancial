/**
 * Phase 6 follow-up — "Skip to main content" link.
 *
 * Visually hidden until it receives keyboard focus (first Tab press on any
 * screen), then jumps to the top-left as a high-contrast pill. Activating it
 * moves focus to the screen's main container (the element with
 * `id="main-content"`, made programmatically focusable via `tabIndex={-1}`),
 * so a keyboard-only player can bypass any persistent header/nav and land
 * directly on the screen's primary content. This is the first focusable
 * element on every screen because it lives in the App shell, outside the
 * GameRouter switch.
 */
export function SkipToMain() {
  return (
    <a
      href="#main-content"
      onClick={(e) => {
        // Programmatic focus so screen readers announce the new region
        // and subsequent Tab presses continue from the main container,
        // not from the link's anchor target alone.
        const el = document.getElementById("main-content");
        if (el) {
          e.preventDefault();
          el.focus();
          el.scrollIntoView({ block: "start" });
        }
      }}
      className="
        sr-only focus:not-sr-only
        focus:fixed focus:top-3 focus:left-3 focus:z-[100]
        focus:px-4 focus:py-2 focus:rounded-xl
        focus:bg-yellow-300 focus:text-purple-950
        focus:font-black focus:text-sm focus:shadow-2xl
      "
    >
      Skip to main content
    </a>
  );
}
