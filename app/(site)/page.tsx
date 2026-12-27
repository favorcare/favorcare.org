import type { Metadata } from "next";
import { Header } from "../../components/Header.tsx";
import { Footer } from "../../components/Footer.tsx";
import { cx } from "../../components/cx.ts";
import { frame } from "../../components/layout/Container.tsx";
import { SectionHeading } from "../../components/layout/SectionHeading.tsx";
import { Eyebrow } from "../../components/Eyebrow.tsx";
import { Button } from "../../components/Button.tsx";
import { CtaBand } from "../../components/CtaBand.tsx";
import { PageHero } from "../../components/PageHero.tsx";
import { VideoEmbed } from "../../components/VideoEmbed.tsx";
import { MapEmbed } from "../../components/MapEmbed.tsx";
import Carousel from "../../islands/Carousel.tsx";
import { ContactForm } from "../../components/ContactForm.tsx";
import { CAROUSEL, HOME } from "../../components/content.ts";
import { pageMetadata, SITE_DESCRIPTION } from "../../components/seo.ts";

export const metadata: Metadata = pageMetadata({
  title: "Favor Care — Giving hope for a better future to those in need",
  description: SITE_DESCRIPTION,
  path: "/",
});

// Homepage cloned from the WP `favor-care-homepage` page (post 6002,
// staging = canonical). Copy verbatim; geometry (type sizes, two-column
// rows, card radii) follows the measured WP layout at 360/768/1280 —
// the exact px values below are those measurements, kept inline until
// they're folded into DESIGN.md display tokens.
//
// WP hides several widgets at every breakpoint; they are not cloned:
// the Prayer Hub kicker, the hero subhead, the "See Event" button, the
// TESTIMONY lorem carousel, and About's second paragraph.
export default function Home() {
  return (
    <>
      <Header />
      <main id="main-content" tabIndex={-1}>
        {/* Hero: photo on black with a yellow-to-black gradient overlay;
            left-aligned display headline, vertically centered in the
            fixed 540px desktop band (justify-center; the PageHero shell
            only centers horizontally). The h1 scale is the homepage's
            own (38/56/70, leading 0.95) and stays in the route. */}
        <PageHero
          image={HOME.hero.image}
          geometry="bare"
          framePad="home"
          sectionClass="justify-center bg-black py-20 md:py-28 lg:h-[540px] lg:py-0"
        >
          <h1 className="max-w-[570px] text-[38px] font-semibold leading-[0.95] tracking-[-2.3px] text-white md:text-[56px] lg:text-[70px] lg:leading-[57px]">
            {HOME.hero.headline}
          </h1>
        </PageHero>

        {/* Care Updates: rounded yellow card with heading, copy, and the
            campaign video header image (image hidden below tablet, as on
            WP). One-off 10px mobile gutter — not the home frame dialect. */}
        <section className="mx-auto w-full max-w-[1140px] px-2.5 py-16 md:px-10 md:py-20 lg:max-w-[1180px] lg:px-5 lg:pt-[30px] lg:pb-10 xl:max-w-[1140px] xl:px-0">
          <div className="rounded-card bg-yellow px-5 py-5 md:px-[50px]">
            <SectionHeading
              title={
                <>
                  <span className="md:hidden lg:inline">
                    {HOME.careUpdates.heading}
                  </span>
                  <span className="hidden md:inline lg:hidden">
                    Care Updates
                  </span>
                </>
              }
              tone="black"
              leading="tight"
            />
            <p className="mt-4 text-[14px] leading-relaxed text-black md:text-[15px] lg:text-base">
              {HOME.careUpdates.body}
            </p>
            <img
              src={HOME.careUpdates.image}
              alt={HOME.careUpdates.imageAlt}
              className="mt-6 hidden aspect-video w-full object-cover md:block"
            />
          </div>
        </section>

        {/* About + Care Updates video: two columns on md+ (video left,
            about right); stacked about-first on mobile, as on WP. */}
        <section
          className={cx(
            frame("home"),
            "grid items-center gap-10 pb-16 md:grid-cols-2 md:pb-20 lg:gap-[88px]",
          )}
        >
          <div className="md:order-2">
            <Eyebrow>{HOME.about.eyebrow}</Eyebrow>
            <SectionHeading
              title={HOME.about.title}
              weight="semibold"
              leading="tight"
              tracking
              className="mt-3"
            />
            <p className="mt-5 text-[14px] leading-relaxed text-primary/80 md:text-[15px] lg:text-lg">
              {HOME.about.body}
            </p>
            <div className="mt-7">
              <Button variant="yellow" size="sm" href={HOME.about.cta.href}>
                {HOME.about.cta.label}
              </Button>
            </div>
          </div>
          <div className="md:order-1">
            <VideoEmbed
              id={HOME.careUpdates.video.id}
              title={HOME.careUpdates.video.title}
            />
          </div>
        </section>

        {/* What we do: centered heading + the six-program media carousel. */}
        <section className={cx(frame("home"), "py-16 text-center md:py-20")}>
          <Eyebrow>{HOME.whatWeDo.eyebrow}</Eyebrow>
          <SectionHeading
            title={HOME.whatWeDo.title}
            weight="semibold"
            leading="tight"
            tracking
            className="mx-auto mt-3 max-w-[784px]"
          />
          <p className="mx-auto mt-5 max-w-[784px] text-[14px] leading-relaxed text-primary/80 md:text-[15px] lg:text-lg">
            {HOME.whatWeDo.body}
          </p>
          <div className="mt-10 md:mt-14">
            <Carousel slides={CAROUSEL} label="What we do programs" />
          </div>
        </section>

        {/* Stories of changed lives: heading, story copy, video. WP shows
            the intro line only in the tablet variant. */}
        <section className="mx-auto w-full max-w-[1140px] px-2.5 py-16 pb-24 md:pb-28 lg:max-w-[1180px] lg:px-5 lg:pb-32 xl:max-w-[1140px] xl:px-0">
          <SectionHeading
            title={HOME.stories.title}
            weight="semibold"
            leading="tight"
            tracking
            align="center"
          />
          <p className="mx-auto mt-5 hidden max-w-[798px] text-center text-[15px] leading-relaxed text-primary/80 md:block lg:hidden">
            {HOME.stories.intro}
          </p>
          <p className="mx-auto mt-5 max-w-[798px] text-center text-[14px] leading-relaxed text-primary/80 md:hidden md:text-[15px] lg:block lg:text-lg">
            {HOME.stories.body}
          </p>
          <div className="mt-10">
            <VideoEmbed
              id={HOME.stories.video.id}
              title={HOME.stories.video.title}
            />
          </div>
        </section>

        {/* Take Action: black band with centered CTA. */}
        <CtaBand
          title={HOME.takeAction.title}
          body={HOME.takeAction.body}
          cta={HOME.takeAction.cta}
        />

        {/* Portrait + Get in touch: portrait left (desktop only, as on WP)
            and the contact form in a rounded yellow card right. */}
        <section
          className={cx(
            frame("home"),
            "grid items-center gap-10 py-16 lg:grid-cols-2",
          )}
        >
          <img
            src={HOME.takeAction.image}
            alt={HOME.takeAction.imageAlt}
            width={719}
            height={1024}
            className="hidden aspect-[719/1024] w-full max-w-[719px] object-cover lg:block"
          />
          <div className="mx-auto w-full max-w-[642px] rounded-card bg-yellow p-6 md:p-[50px]">
            <SectionHeading
              title={HOME.contact.title}
              tone="black"
              weight="semibold"
              leading="tight"
              tracking
            />
            <p className="mt-4 text-[14px] leading-relaxed text-black/80 md:text-[15px] lg:text-lg">
              {HOME.contact.body}
            </p>
            <div className="mt-8 text-black [&_a]:text-black">
              <ContactForm newsletter />
            </div>
          </div>
        </section>

        {/* We'd love to hear from you: black strip with email. */}
        <section className="bg-black px-5 py-12 md:px-10 lg:py-[70px]">
          <div
            className={cx(
              frame(),
              "grid items-center gap-6 md:grid-cols-[1fr_auto]",
            )}
          >
            <div>
              <h2 className="text-[38px] font-semibold leading-tight tracking-tight text-white md:text-[39px] lg:text-[48px]">
                {HOME.contact.loveTitle}
              </h2>
              <p className="mt-4 max-w-[633px] text-[14px] leading-relaxed text-white/80 md:text-[15px] lg:text-lg">
                {HOME.contact.loveBody}
              </p>
            </div>
            <a
              href="mailto:info@favorcare.org"
              className="justify-self-center text-lg font-semibold text-white underline hover:text-yellow"
            >
              info@favorcare.org
            </a>
          </div>
        </section>

        {/* Map: full-bleed Google Maps embed (favor Church, EDSA
            Shangri-La). */}
        <MapEmbed src={HOME.contact.map.src} title={HOME.contact.map.title} />
      </main>
      <Footer />
    </>
  );
}
