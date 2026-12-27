import type { ReactNode } from "react";
import "./theme.css";

// Coffee for a Cause campaign layout. Wraps every route under
// /coffeeforacause in the `.cfac` theme scope (./theme.css — the campaign's
// token remaps, see DESIGN.md "Sub-brand themes"). Each page renders its own
// CfacHeader and CfacFooter, because a layout cannot tell which page it wraps
// and only the landing page has the form their DONATE links jump to.
export default function CfacLayout({ children }: { children: ReactNode }) {
  return (
    <div className="cfac flex min-h-screen flex-col bg-surface text-on-surface">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[100] focus:bg-primary focus:px-4 focus:py-2 focus:text-on-primary"
      >
        Skip to content
      </a>
      {children}
    </div>
  );
}
