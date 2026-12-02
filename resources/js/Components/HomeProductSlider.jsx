import React, { useEffect, useState } from "react";
import { Link } from "@inertiajs/react";
import { Swiper, SwiperSlide } from "swiper/react";
import { Autoplay, Navigation } from "swiper/modules";
import "swiper/css";
import "swiper/css/navigation";
import "swiper/css/autoplay";

export default function HomeProductSlider({
       title,
       viewAllHref = "/marketplace",
       viewAllLabel = "View All",
       viewAllExternal = false,
       items = [],
       renderItem,
       backgroundColor,
       emptyFallback = null,
}) {
       const [swiperInstance, setSwiperInstance] = useState(null);
       const [prevEl, setPrevEl] = useState(null);
       const [nextEl, setNextEl] = useState(null);
       const displayItems = (items || []).slice(0, 12);
       const canLoop = displayItems.length > 4;

       useEffect(() => {
              if (!swiperInstance || swiperInstance.destroyed || !prevEl || !nextEl) return;
              if (swiperInstance.params.navigation && typeof swiperInstance.params.navigation !== "boolean") {
                     swiperInstance.params.navigation.prevEl = prevEl;
                     swiperInstance.params.navigation.nextEl = nextEl;
                     swiperInstance.navigation.destroy();
                     swiperInstance.navigation.init();
                     swiperInstance.navigation.update();
              }
       }, [swiperInstance, prevEl, nextEl]);

       return (
              <section
                     className="featured-product home-slider-section"
                     style={backgroundColor ? { backgroundColor } : undefined}
              >
                     <div className="container">
                            <div className="home-section-header">
                                   <div className="featured-heading mb-0">
                                          <h2>{title}</h2>
                                   </div>

                                   <div className="home-section-actions">
                                          {displayItems.length > 1 && (
                                                 <div className="home-slider-nav d-none d-md-inline-flex">
                                                        <button
                                                               ref={setPrevEl}
                                                               type="button"
                                                               className="home-slider-arrow"
                                                               aria-label={`Previous ${title}`}
                                                        >
                                                               <i className="fa-solid fa-chevron-left" aria-hidden="true" />
                                                        </button>
                                                        <button
                                                               ref={setNextEl}
                                                               type="button"
                                                               className="home-slider-arrow"
                                                               aria-label={`Next ${title}`}
                                                        >
                                                               <i className="fa-solid fa-chevron-right" aria-hidden="true" />
                                                        </button>
                                                 </div>
                                          )}

                                          {viewAllExternal ? (
                                                 <a
                                                        href={viewAllHref}
                                                        className="section-view-all-btn"
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                 >
                                                        {viewAllLabel}
                                                 </a>
                                          ) : (
                                                 <Link href={viewAllHref} className="section-view-all-btn">
                                                        {viewAllLabel}
                                                 </Link>
                                          )}
                                   </div>
                            </div>

                            {displayItems.length > 0 ? (
                                   <div className="home-product-slider">
                                          <Swiper
                                                 modules={[Autoplay, Navigation]}
                                                 onSwiper={setSwiperInstance}
                                                 navigation={{ prevEl, nextEl }}
                                                 loop={canLoop}
                                                 rewind={!canLoop && displayItems.length > 1}
                                                 autoplay={
                                                        displayItems.length > 1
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
                                                        1200: { slidesPerView: 3.5, spaceBetween: 22 },
                                                 }}
                                          >
                                                 {displayItems.map((item, index) => (
                                                        <SwiperSlide key={`${item?.id ?? item?.slug ?? "item"}-${index}`}>
                                                               {renderItem(item, index)}
                                                        </SwiperSlide>
                                                 ))}
                                          </Swiper>
                                   </div>
                            ) : (
                                   emptyFallback
                            )}
                     </div>
              </section>
       );
}
