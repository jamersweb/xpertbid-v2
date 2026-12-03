"use client";

import Link from "next/link";
import { Autoplay, EffectFade } from "swiper/modules";
import { Swiper, SwiperSlide } from "swiper/react";
import "swiper/css";
import "swiper/css/effect-fade";
import "swiper/css/autoplay";
import { assetImage } from "@/lib/site";

export type HeroSlide = {
  image: string;
  mobileImage?: string;
  href: string;
  alt?: string;
};

function getSourceMimeType(src?: string) {
  const cleanSrc = (src || "").split("?")[0].toLowerCase();
  if (cleanSrc.endsWith(".png")) return "image/png";
  if (cleanSrc.endsWith(".webp")) return "image/webp";
  if (cleanSrc.endsWith(".jpg") || cleanSrc.endsWith(".jpeg")) return "image/jpeg";
  return undefined;
}

const MOBILE_BANNER = {
  image: assetImage("XpertBuildBanner1.png"),
  href: "/properties?listing_type=normal",
  alt: "XpertBuild — Everything your home needs in one place",
};

const DESKTOP_BANNER = {
  image: assetImage("herobanner.png"),
  href: "/properties?listing_type=normal",
  alt: "XpertBuild — Everything your home needs in one place",
};

type HeroSectionProps = {
  fluid?: boolean;
  className?: string;
  slides?: HeroSlide[];
};

export function HeroSection({
  fluid = true,
  className = "my-5",
  slides,
}: HeroSectionProps = {}) {
  const containerClass = fluid
    ? "container-fluid px-3 px-lg-5 property-hero-container"
    : "container property-hero-container";

  return (
    <section className={`final-banner-section ${className}`}>
      <div className={containerClass}>
        <div className="hero-banner-shell">
          {slides && slides.length > 0 ? (
            <Swiper
              modules={[Autoplay, EffectFade]}
              effect="fade"
              fadeEffect={{ crossFade: true }}
              loop={slides.length > 1}
              speed={1000}
              autoplay={
                slides.length > 1
                  ? { delay: 3000, disableOnInteraction: false }
                  : false
              }
              className="hero-slider"
            >
              {slides.map((slide, idx) => {
                const mobileSrc = slide.mobileImage || slide.image;
                return (
                  <SwiperSlide key={`${slide.image}-${idx}`}>
                    <Link href={slide.href} className="hero-banner-link">
                      <picture>
                        <source
                          media="(max-width: 767px)"
                          srcSet={mobileSrc}
                          type={getSourceMimeType(mobileSrc)}
                          width={800}
                          height={500}
                        />
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={slide.image}
                          alt={slide.alt || `Marketplace Banner ${idx + 1}`}
                          width={1920}
                          height={620}
                          loading={idx === 0 ? "eager" : "lazy"}
                          fetchPriority={idx === 0 ? "high" : "auto"}
                          className="hero-banner-image"
                        />
                      </picture>
                    </Link>
                  </SwiperSlide>
                );
              })}
            </Swiper>
          ) : (
            <>
              {/* Mobile: single static banner */}
              <div className="d-md-none">
                <Link href={MOBILE_BANNER.href} className="hero-banner-link">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={MOBILE_BANNER.image}
                    alt={MOBILE_BANNER.alt}
                    className="hero-banner-image"
                  />
                </Link>
              </div>

              {/* Desktop / tablet: single herobanner */}
              <div className="d-none d-md-block">
                <Link href={DESKTOP_BANNER.href} className="hero-banner-link">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={DESKTOP_BANNER.image}
                    alt={DESKTOP_BANNER.alt}
                    className="hero-banner-image"
                  />
                </Link>
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
