import React, { useEffect, useState } from 'react';
import { Link } from '@inertiajs/react';
import { Swiper, SwiperSlide } from 'swiper/react';
import { Autoplay, Navigation } from 'swiper/modules';
import 'swiper/css';
import 'swiper/css/navigation';
import 'swiper/css/autoplay';
import MarketplaceCard from '@/Components/Marketplace/MarketplaceCard';

export default function HomeListingSection({ id, title, items = [], viewAllUrl = null, embedded = false }) {
    const [swiperInstance, setSwiperInstance] = useState(null);
    const [prevEl, setPrevEl] = useState(null);
    const [nextEl, setNextEl] = useState(null);

    const displayItems = (items || []).slice(0, 12);
    const canLoop = displayItems.length > 4;

    useEffect(() => {
        if (!swiperInstance || swiperInstance.destroyed || !prevEl || !nextEl) return;
        if (swiperInstance.params.navigation && typeof swiperInstance.params.navigation !== 'boolean') {
            swiperInstance.params.navigation.prevEl = prevEl;
            swiperInstance.params.navigation.nextEl = nextEl;
            swiperInstance.navigation.destroy();
            swiperInstance.navigation.init();
            swiperInstance.navigation.update();
        }
    }, [swiperInstance, prevEl, nextEl]);

    if (!displayItems.length) return null;

    return (
        <section id={id} className={embedded ? 'pt-2' : 'bg-white py-8'}>
            <div className={embedded ? '' : 'max-w-7xl mx-auto px-4 sm:px-6 lg:px-8'}>
                {/* Header: Title Left + Arrows & View All Right */}
                <div className="flex items-center justify-between gap-3 mb-5">
                    <h2 className="text-xl sm:text-[26px] font-extrabold text-[#1D2433] tracking-tight">
                        {title}
                    </h2>

                    <div className="flex items-center gap-2 shrink-0">
                        {displayItems.length > 1 && (
                            <div className="hidden md:inline-flex items-center gap-2">
                                <button
                                    ref={setPrevEl}
                                    type="button"
                                    aria-label={`Previous ${title}`}
                                    className="h-9 w-9 rounded-lg border border-gray-200 bg-white text-gray-600 hover:bg-gray-100 flex items-center justify-center transition-colors shadow-2xs"
                                >
                                    <i className="fa-solid fa-chevron-left text-xs"></i>
                                </button>
                                <button
                                    ref={setNextEl}
                                    type="button"
                                    aria-label={`Next ${title}`}
                                    className="h-9 w-9 rounded-lg border border-gray-200 bg-white text-gray-600 hover:bg-gray-100 flex items-center justify-center transition-colors shadow-2xs"
                                >
                                    <i className="fa-solid fa-chevron-right text-xs"></i>
                                </button>
                            </div>
                        )}
                        <Link
                            href={viewAllUrl || route('marketplace.index')}
                            className="h-9 inline-flex items-center rounded-lg border border-gray-200 bg-white px-4 text-xs font-semibold text-gray-800 hover:bg-gray-100 transition-colors shadow-2xs"
                        >
                            View All
                        </Link>
                    </div>
                </div>

                {/* Swiper Carousel matching xpertbid-v2 (3.5 slides on desktop, no scrollbar) */}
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
                    className="!px-3 !-mx-3 !py-5 !-my-3"
                >
                    {displayItems.map((item, index) => (
                        <SwiperSlide key={`${item.id}-${index}`}>
                            <MarketplaceCard item={item} />
                        </SwiperSlide>
                    ))}
                </Swiper>
            </div>
        </section>
    );
}
