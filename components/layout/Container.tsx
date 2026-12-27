import type { ReactNode } from "react";
import { cx } from "../cx.ts";

export type ContainerPad = "page" | "home";

// The WP content frame: 1140px, centered, full-width below. Gutters were
// measured per page family — subpages keep 10px at 768 (Elementor's
// default), the homepage uses 40px.
//
// The 20px between `lg` and `xl` is ours, not WP's: the 1140px frame leaves no
// margin of its own until the window is wider than that, so text would touch
// the window's edge.
const GUTTERS: Record<ContainerPad, string> = {
  page: "px-5 md:px-2.5 lg:px-5 xl:px-0",
  home: "px-5 md:px-10 lg:px-5 xl:px-0",
};

/** Gutter classes alone, for full-bleed sections whose background spans
 *  the viewport while an inner `frame()` holds the 1140px measure
 *  (e.g. `<section className={cx(gutter(), "bg-black py-20")}>`). Defaults to
 *  the `page` dialect (20px at 360, 10px at 768, 20px at 1024, none at
 *  1280). */
export function gutter(pad: ContainerPad = "page"): string {
  return GUTTERS[pad];
}

/** Frame + gutter classes for elements that are not a plain `<div>`
 *  (e.g. `<section className={cx(frame("page"), "py-16")}>`). No trailing
 *  space — always compose with `cx()`, never `+`.
 *
 *  With `pad` the gutters sit inside the max-width, so between `lg` and `xl`
 *  it grows by both of them (1180px) to keep the content at 1140px. */
export function frame(pad?: ContainerPad): string {
  return cx(
    "mx-auto w-full max-w-[1140px]",
    pad && cx("lg:max-w-[1180px] xl:max-w-[1140px]", gutter(pad)),
  );
}

export interface ContainerProps {
  /** Gutter dialect; omit for sections that carry their own padding. */
  pad?: ContainerPad;
  /** Extra classes (e.g. `"py-20"` for section-specific vertical rhythm). */
  className?: string;
  children?: ReactNode;
}

/** The 1140px content frame as a `<div>`; `pad` adds the measured gutters. */
export function Container({ pad, className: extra, children }: ContainerProps) {
  return <div className={cx(frame(pad), extra)}>{children}</div>;
}

export default Container;
