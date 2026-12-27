"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronLeftIcon, ChevronRightIcon } from "../components/icons.tsx";

export interface CarouselSlide {
  src: string;
  alt?: string;
  caption: string;
  href?: string;
}

export interface CarouselProps {
  slides: CarouselSlide[];
  /** Accessible name for the carousel region. */
  label: string;
}

const ARROW =
  "absolute top-[38%] flex h-12 w-12 items-center justify-center rounded-full bg-primary text-on-primary transition-opacity hover:opacity-90";

// Media carousel cloned from the WP Elementor `media-carousel` widget
// (homepage "What We Do"): horizontally scrolling photo cards with a black
// caption overlay (hover-revealed — WP keeps it at opacity 0), chevron
// arrows and pagination dots. CSS scroll-snap provides the swipe/trackpad
// behavior; the island JS only drives the arrows and dots.
//
// WP's arrows are bare white chevrons. Here they sit on a primary disc:
// bare, they vanish on the white page from `xl` and on light photos below.
// Below `lg` the discs hang into the page gutter so they clear the hover
// captions of the photos in full view.
//
// WP's desktop arrows hang 57px outside the 1140px frame, which takes a
// 1254px window. Between `lg` and `xl` they sit over the photos instead:
// hung outside, they widen the page and it scrolls sideways.
//
// The photo is a decorative background, so alt text lives on the caption
// link rather than an <img>.
export default function Carousel({ slides, label }: CarouselProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const onScroll = () => {
      const cards = track.querySelectorAll<HTMLElement>("[data-slide]");
      if (cards.length < 2) return;
      const step = cards[1].offsetLeft - cards[0].offsetLeft || 1;
      setActive(Math.round(track.scrollLeft / step));
    };
    track.addEventListener("scroll", onScroll, { passive: true });
    return () => track.removeEventListener("scroll", onScroll);
  }, []);

  const go = (dir: 1 | -1) => {
    const track = trackRef.current;
    if (!track) return;
    const cards = track.querySelectorAll<HTMLElement>("[data-slide]");
    if (cards.length < 2) return;
    const step = cards[1].offsetLeft - cards[0].offsetLeft;
    const next = Math.min(
      Math.max(0, Math.round(track.scrollLeft / step) + dir),
      cards.length - 1,
    );
    track.scrollTo({ left: next * step, behavior: "smooth" });
  };

  const goTo = (i: number) => {
    const track = trackRef.current;
    if (!track) return;
    const cards = track.querySelectorAll<HTMLElement>("[data-slide]");
    if (cards.length < 2) return;
    track.scrollTo({
      left: i * (cards[1].offsetLeft - cards[0].offsetLeft),
      behavior: "smooth",
    });
  };

  return (
    <div role="region" aria-roledescription="carousel" aria-label={label}>
      <div className="relative">
        <div
          ref={trackRef}
          className="flex snap-x snap-mandatory gap-2.5 overflow-x-auto pb-10 [scrollbar-width:none] md:gap-[10px] lg:gap-[18px] [&::-webkit-scrollbar]:hidden"
        >
          {slides.map((slide, i) => (
            <a
              key={slide.caption}
              href={slide.href ?? "#"}
              data-slide
              role="group"
              aria-roledescription="slide"
              aria-label={`${i + 1} of ${slides.length}: ${slide.caption}`}
              className="group relative block h-[318px] w-[257px] shrink-0 snap-start overflow-hidden rounded-card bg-primary bg-cover bg-center md:h-[245px] md:w-[222px] lg:h-[470px] lg:w-[368px]"
              style={{ backgroundImage: `url(${slide.src})` }}
            >
              <span className="absolute inset-0 flex items-center justify-center bg-black p-5 text-center text-white opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus-visible:opacity-100 md:text-[26px] lg:text-[36px]">
                {slide.caption}
              </span>
            </a>
          ))}
        </div>

        <button
          type="button"
          aria-label="Previous slide"
          onClick={() => go(-1)}
          className={`${ARROW} -left-4 md:-left-7 lg:left-2.5 xl:-left-[57px]`}
        >
          <ChevronLeftIcon size={30} />
        </button>
        <button
          type="button"
          aria-label="Next slide"
          onClick={() => go(1)}
          className={`${ARROW} -right-4 md:-right-7 lg:right-2.5 xl:-right-[57px]`}
        >
          <ChevronRightIcon size={30} />
        </button>
      </div>

      <div className="flex justify-center gap-2">
        {slides.map((slide, i) => (
          <button
            key={slide.caption}
            type="button"
            aria-label={`Go to slide ${i + 1}: ${slide.caption}`}
            aria-current={i === active}
            onClick={() => goTo(i)}
            className={`h-2 w-2 rounded-full transition-colors ${
              i === active ? "bg-primary" : "bg-primary/30 hover:bg-primary/60"
            }`}
          />
        ))}
      </div>
    </div>
  );
}
