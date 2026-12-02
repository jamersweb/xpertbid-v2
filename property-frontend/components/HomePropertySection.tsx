"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { Swiper as SwiperType } from "swiper";
import { Autoplay, Navigation } from "swiper/modules";
import { Swiper, SwiperSlide } from "swiper/react";
import "swiper/css";
import "swiper/css/navigation";
import "swiper/css/autoplay";
import { PropertyCardView } from "@/components/PropertyCard";
import type { PropertyCard } from "@/types/property";

type Props = {
  title: string;
  viewAllHref: string;
  properties: PropertyCard[];
  /** Alternating home bands like v2: default grey, tone="alt" soft white/grey */
  tone?: "default" | "alt" | "white";
};

export function HomePropertySection({
  title,
  viewAllHref,
  properties,
  tone = "default",
}: Props) {
  const [swiperInstance, setSwiperInstance] = useState<SwiperType | null>(null);
  const [prevEl, setPrevEl] = useState<HTMLButtonElement | null>(null);
  const [nextEl, setNextEl] = useState<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!swiperInstance || swiperInstance.destroyed || !prevEl || !nextEl) return;
    if (
      swiperInstance.params.navigation &&
      typeof swiperInstance.params.navigation !== "boolean"
    ) {
      swiperInstance.params.navigation.prevEl = prevEl;
      swiperInstance.params.navigation.nextEl = nextEl;
      swiperInstance.navigation.destroy();
      swiperInstance.navigation.init();
      swiperInstance.navigation.update();
    }
  }, [swiperInstance, prevEl, nextEl]);

  const items = properties.slice(0, 12);
  if (!items.length) return null;
  const canLoop = items.length > 4;

  const backgroundColor =
    tone === "white" ? "#FFFFFF" : tone === "alt" ? "#F9F9F9" : "#F1F1F1";

  return (
    <section
      className="featured-product home-property-section"
      style={{ backgroundColor }}
    >
      <div className="container-fluid px-3 px-lg-5">
        <div className="home-section-header">
          <div className="featured-heading mb-0">
            <h2>{title}</h2>
          </div>

          <div className="home-section-actions">
            {items.length > 1 ? (
              <div className="home-slider-nav d-none d-md-inline-flex">
                <button
                  ref={setPrevEl}
                  type="button"
                  className="home-slider-arrow"
                  aria-label={`Previous ${title}`}
                >
                  <svg
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M15 18l-6-6 6-6" />
                  </svg>
                </button>
                <button
                  ref={setNextEl}
                  type="button"
                  className="home-slider-arrow"
                  aria-label={`Next ${title}`}
                >
                  <svg
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M9 18l6-6-6-6" />
                  </svg>
                </button>
              </div>
            ) : null}

            <Link href={viewAllHref} className="section-view-all-btn">
              View All
            </Link>
          </div>
        </div>

        <div className="home-property-slider">
          <Swiper
            modules={[Autoplay, Navigation]}
            onSwiper={setSwiperInstance}
            navigation={{ prevEl, nextEl }}
            loop={canLoop}
            rewind={!canLoop && items.length > 1}
            autoplay={
              items.length > 1
                ? {
                    delay: 3000,
                    disableOnInteraction: false,
                    pauseOnMouseEnter: true,
                  }
                : false
            }
            speed={650}
            spaceBetween={14}
            slidesPerView={1.2}
            breakpoints={{
              576: { slidesPerView: 2.15, spaceBetween: 18 },
              992: { slidesPerView: 3.1, spaceBetween: 20 },
              1200: { slidesPerView: 3.5, spaceBetween: 20 },
            }}
          >
            {items.map((property) => (
              <SwiperSlide key={property.id}>
                <PropertyCardView property={property} />
              </SwiperSlide>
            ))}
          </Swiper>
        </div>
      </div>
    </section>
  );
}
