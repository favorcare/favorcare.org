import type { Metadata } from "next";
import { Header } from "../../../components/Header.tsx";
import { Footer } from "../../../components/Footer.tsx";
import { PageHero } from "../../../components/PageHero.tsx";
import { SectionHeading } from "../../../components/layout/SectionHeading.tsx";
import { Button } from "../../../components/Button.tsx";
import Slideshow from "../../../islands/Slideshow.tsx";
import { WHAT_WE_DO } from "../../../components/content.ts";
import { HeroLead, PageTitle } from "../../../components/PageTitle.tsx";
import { cx } from "../../../components/cx.ts";
import { frame, gutter } from "../../../components/layout/Container.tsx";
import { pageMetadata } from "../../../components/seo.ts";

export const metadata: Metadata = pageMetadata({
  title: "What we do — Favor Care",
  description: WHAT_WE_DO.hero.subtitle,
  path: "/what-we-do",
  image: WHAT_WE_DO.hero.image,
});

// What-we-do page cloned from the WP page (post 1835, staging = canonical).
// Copy is verbatim; geometry follows the measured WP layout at 360/768/1280
// — px values below are those measurements, inline until they're folded
// into DESIGN.md display tokens. WP's content frame is 1140px with 20px
// gutters at 360, 10px at 768, none at 1280.
//
// WP hides at every breakpoint and they are not cloned: the Education
// video + "Give the gift of Education" Legacy Offering block. WP hides the
// five non-Education labels + summaries with visibility:hidden (keeping
// their space); here they're removed outright so text and slides align.
// WP's 10px hero subtitle on mobile is raised to 14px for legibility.
export default function WhatWeDoPage() {
  return (
    <>
      <Header />
      <main id="main-content" tabIndex={-1}>
        {/* Hero: kids3.png photo (50% 50% at every breakpoint) with the
            black→yellow gradient overlay at WP's 0.5 opacity. */}
        <PageHero
          image={WHAT_WE_DO.hero.image}
          imageClass="bg-[position:50%_50%]"
          overlayClass="opacity-50"
        >
          <PageTitle>{WHAT_WE_DO.hero.title}</PageTitle>
          <HeroLead measureClass="max-w-[260px] md:max-w-[560px] lg:max-w-[784px]">
            {WHAT_WE_DO.hero.subtitle}
          </HeroLead>
        </PageHero>

        {/* Program rows: alternating text/slides split (50/30/50) with
            the slideshow vertically paired against the copy; stacked
            slideshow-first below md. */}
        {WHAT_WE_DO.programs.map((p, i) => (
          <section
            key={p.label}
            className={cx(gutter(), "pt-5 first:pt-9 md:pt-20")}
          >
            <div
              className={cx(
                frame(),
                "grid items-center gap-6 md:grid-cols-2 md:gap-[30px]",
              )}
            >
              <div className={i % 2 === 0 ? "md:order-2" : "md:order-1"}>
                <Slideshow images={p.slides} label={`${p.label} photos`} />
              </div>
              <div className={i % 2 === 0 ? "md:order-1" : "md:order-2"}>
                {/* WP paints only Education's label + summary. The five
                    other programs drop them entirely (`hidden`, not WP's
                    visibility:hidden) so their reserved space doesn't push
                    the body below its slideshow. */}
                <SectionHeading
                  title={p.label}
                  align="left"
                  className={i > 0 ? "hidden" : ""}
                />
                <p
                  className={cx(
                    "mt-1 text-left text-[18px] leading-relaxed text-primary md:mt-2 md:text-[20px] lg:text-[36px] lg:leading-[44px]",
                    i > 0 && "hidden",
                  )}
                >
                  {p.summary}
                </p>
                <p
                  className={cx(
                    "text-left text-sm leading-relaxed text-primary md:text-[15px] md:leading-[26px] lg:text-lg",
                    i === 0 && "mt-4",
                  )}
                >
                  {p.body}
                </p>
              </div>
            </div>
          </section>
        ))}

        {/* Donate + Take Action: WP's paired rounded cards — yellow with
            a black GIVE pill, black with a white GET INVOLVED pill. */}
        <section className={cx(gutter(), "py-20")}>
          <div
            className={cx(
              frame(),
              "grid grid-cols-1 gap-10 md:grid-cols-2 md:gap-0 lg:gap-10",
            )}
          >
            <div className="flex flex-col items-center gap-4 rounded-card bg-yellow px-6 py-6 md:py-25">
              <SectionHeading
                title={WHAT_WE_DO.donate.title}
                tone="black"
                size="card"
                align="center"
              />
              <p className="text-center text-sm leading-relaxed text-black md:text-[15px] md:leading-[26px] lg:text-lg">
                {WHAT_WE_DO.donate.body}
              </p>
              <Button
                variant="black"
                className="mt-4"
                href={WHAT_WE_DO.donate.cta.href}
              >
                {WHAT_WE_DO.donate.cta.label}
              </Button>
            </div>
            <div className="flex flex-col items-center gap-4 rounded-card bg-black px-6 py-6 md:py-25">
              <SectionHeading
                title={WHAT_WE_DO.takeAction.title}
                tone="white"
                size="card"
                align="center"
              />
              <p className="text-center text-sm leading-relaxed text-white md:text-[15px] md:leading-[26px] lg:text-lg">
                {WHAT_WE_DO.takeAction.body}
              </p>
              <Button
                variant="white"
                className="mt-4"
                href={WHAT_WE_DO.takeAction.cta.href}
              >
                {WHAT_WE_DO.takeAction.cta.label}
              </Button>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
