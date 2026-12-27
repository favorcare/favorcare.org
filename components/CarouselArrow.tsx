import { ChevronLeftIcon, ChevronRightIcon } from "./icons.tsx";
import { cx } from "./cx.ts";

export interface CarouselArrowProps {
  /** Which way it moves; picks the chevron and the accessible name. */
  direction: "previous" | "next";
  onClick?: () => void;
  /** Placement over the carousel's frame, e.g. `absolute left-2.5`. */
  className?: string;
}

/**
 * The previous/next button of the photo carousels: a white chevron on a
 * 48px `primary` disc. WP's arrows are bare white chevrons, which vanish
 * on light photos and on the white page; the disc keeps them at 13:1 or
 * better whatever is behind, the hover fade included.
 */
export function CarouselArrow({
  direction,
  onClick,
  className,
}: CarouselArrowProps) {
  const Chevron = direction === "previous" ? ChevronLeftIcon : ChevronRightIcon;
  return (
    <button
      type="button"
      aria-label={direction === "previous" ? "Previous slide" : "Next slide"}
      onClick={onClick}
      className={cx(
        "flex h-12 w-12 items-center justify-center rounded-full bg-primary text-on-primary transition-opacity hover:opacity-90",
        className,
      )}
    >
      <Chevron size={30} />
    </button>
  );
}
