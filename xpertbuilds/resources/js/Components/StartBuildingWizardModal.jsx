import React, { useEffect, useMemo, useState } from 'react';
import { router, usePage } from '@inertiajs/react';

const NEED_OPTIONS = [
    {
        id: 'architect',
        title: 'Architect',
        subtitle: 'Floor plans & 3D design',
        icon: 'fa-compass-drafting',
    },
    {
        id: 'contractor',
        title: 'Contractor',
        subtitle: 'Grey structure & turnkey',
        icon: 'fa-helmet-safety',
    },
    {
        id: 'materials',
        title: 'Construction materials',
        subtitle: 'Cement, steel, bricks…',
        icon: 'fa-cubes',
    },
];

function findByKeyword(list = [], keywords = []) {
    if (!Array.isArray(list)) return null;
    return (
        list.find((cat) => {
            const hay = `${cat?.name || ''} ${cat?.slug || ''}`.toLowerCase();
            return keywords.some((kw) => hay.includes(kw));
        }) || null
    );
}

export default function StartBuildingWizardModal({ open, step, setStep, onClose }) {
    const { navCategories = [] } = usePage().props || {};
    const [fallbackNotice, setFallbackNotice] = useState('');

    useEffect(() => {
        if (!open) return undefined;
        const onKey = (event) => {
            if (event.key === 'Escape') onClose();
        };
        document.addEventListener('keydown', onKey);
        return () => document.removeEventListener('keydown', onKey);
    }, [open, onClose]);

    const resolvedRoutes = useMemo(() => {
        const typeUrl = (slug) => `/marketplace/${slug}/normal-products`;

        const propertiesRoot = findByKeyword(navCategories, ['propert']);
        const forSaleSub = findByKeyword(propertiesRoot?.sub_categories, ['for sale', 'sale']);
        const plotUrl = forSaleSub?.slug
            ? typeUrl('sale-land')
            : propertiesRoot?.slug
            ? typeUrl(propertiesRoot.slug)
            : '/marketplace/real-estate-property-auction/normal-products';

        const builderRoot = findByKeyword(navCategories, ['home builder', 'builder']);
        const contractorsSub = findByKeyword(builderRoot?.sub_categories, ['contractor', 'building service']);
        const materialsSub = findByKeyword(builderRoot?.sub_categories, ['raw construction', 'material']);

        const builderFallbackUrl = builderRoot?.slug ? typeUrl(builderRoot.slug) : '/marketplace/home-builder/normal-products';

        return {
            plotUrl,
            builderFallbackUrl,
            architect: {
                url: contractorsSub?.slug
                    ? typeUrl('architects-3d-floor-plan-designers-s1337')
                    : builderFallbackUrl,
                usedFallback: !contractorsSub,
            },
            contractor: {
                url: contractorsSub?.slug ? typeUrl(contractorsSub.slug) : builderFallbackUrl,
                usedFallback: !contractorsSub,
            },
            materials: {
                url: materialsSub?.slug ? typeUrl(materialsSub.slug) : builderFallbackUrl,
                usedFallback: !materialsSub,
            },
        };
    }, [navCategories]);

    if (!open) return null;

    const handleFindPlot = () => {
        onClose();
        router.visit(resolvedRoutes.plotUrl);
    };

    const handleSelectNeed = (needId) => {
        const target = resolvedRoutes[needId] || { url: resolvedRoutes.builderFallbackUrl, usedFallback: true };
        if (target.usedFallback) {
            setFallbackNotice('Showing all Home Builder listings');
            window.setTimeout(() => {
                setFallbackNotice('');
                onClose();
                router.visit(target.url);
            }, 700);
            return;
        }
        onClose();
        router.visit(target.url);
    };

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-[2px] p-0 sm:p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="startBuildingTitle"
            onClick={(e) => {
                if (e.target === e.currentTarget) onClose();
            }}
        >
            <div className="relative w-full h-full sm:h-auto sm:max-w-[520px] sm:rounded-2xl bg-white shadow-2xl px-5 py-7 sm:px-6 sm:pt-7 sm:pb-8 text-center overflow-y-auto">
                {/* Close button (matching renovation-frontend) */}
                <button
                    type="button"
                    onClick={onClose}
                    aria-label="Close"
                    className="absolute right-5 top-[18px] z-10 inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#ededed] text-[12px] text-[#23262f] hover:bg-[#e2e2e2] cursor-pointer border-0 p-0"
                >
                    <i className="fa-solid fa-xmark leading-none" />
                </button>

                {/* Back button on Step 2 (matching renovation-frontend) */}
                {step === 'need' && (
                    <button
                        type="button"
                        onClick={() => {
                            setFallbackNotice('');
                            setStep('plot');
                        }}
                        aria-label="Back"
                        className="absolute left-5 top-[18px] z-10 inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#ededed] text-[12px] text-[#23262f] hover:bg-[#e2e2e2] cursor-pointer border-0 p-0"
                    >
                        <i className="fa-solid fa-arrow-left leading-none" />
                    </button>
                )}

                {step === 'plot' ? (
                    <div className="text-center">
                        <h3 id="startBuildingTitle" className="text-2xl font-bold text-[#23262f] mb-2">
                            Start Building
                        </h3>
                        <p className="text-[15px] font-medium text-[#6b7280] mb-6">
                            Do you have a plot?
                        </p>

                        <div className="flex flex-col gap-3">
                            <button
                                type="button"
                                onClick={() => {
                                    setFallbackNotice('');
                                    setStep('need');
                                }}
                                className="flex flex-col items-start gap-1 w-full text-left px-[18px] py-4 rounded-xl border border-[#e5e7eb] bg-[#fafafa] shadow-[8px_10px_28px_0_#0000000f] hover:border-[#43ace9] hover:bg-[#f0f9ff] hover:-translate-y-0.5 transition-all cursor-pointer"
                            >
                                <span className="text-[17px] font-bold text-[#23262f] leading-snug">Yes</span>
                                <span className="text-[13px] font-medium text-[#6b7280] leading-snug">
                                    I already own land
                                </span>
                            </button>

                            <button
                                type="button"
                                onClick={handleFindPlot}
                                className="flex flex-col items-start gap-1 w-full text-left px-[18px] py-4 rounded-xl border border-[#e5e7eb] bg-[#fafafa] shadow-[8px_10px_28px_0_#0000000f] hover:border-[#43ace9] hover:bg-[#f0f9ff] hover:-translate-y-0.5 transition-all cursor-pointer"
                            >
                                <span className="text-[17px] font-bold text-[#23262f] leading-snug">No</span>
                                <span className="text-[13px] font-medium text-[#6b7280] leading-snug">
                                    Help me find a plot
                                </span>
                            </button>

                            <button
                                type="button"
                                onClick={() => {
                                    setFallbackNotice('');
                                    setStep('need');
                                }}
                                className="flex flex-col items-start gap-1 w-full text-left px-[18px] py-4 rounded-xl border border-[#e5e7eb] bg-[#fafafa] shadow-[8px_10px_28px_0_#0000000f] hover:border-[#43ace9] hover:bg-[#f0f9ff] hover:-translate-y-0.5 transition-all cursor-pointer"
                            >
                                <span className="text-[17px] font-bold text-[#23262f] leading-snug">Not sure</span>
                                <span className="text-[13px] font-medium text-[#6b7280] leading-snug">
                                    Browse building services
                                </span>
                            </button>
                        </div>
                    </div>
                ) : (
                    <div className="text-center">
                        <h3 id="startBuildingTitle" className="text-2xl font-bold text-[#23262f] mb-2">
                            What do you need?
                        </h3>
                        <p className="text-[15px] font-medium text-[#6b7280] mb-5">
                            Choose a category to browse suppliers and services.
                        </p>

                        {fallbackNotice && (
                            <p className="text-[13px] text-[#43ace9] mb-4">{fallbackNotice}</p>
                        )}

                        <div className="flex flex-col gap-3">
                            {NEED_OPTIONS.map((opt) => (
                                <button
                                    key={opt.id}
                                    type="button"
                                    onClick={() => handleSelectNeed(opt.id)}
                                    className="flex flex-col items-start gap-1 w-full text-left px-[18px] py-4 rounded-xl border border-[#e5e7eb] bg-[#fafafa] shadow-[8px_10px_28px_0_#0000000f] hover:border-[#43ace9] hover:bg-[#f0f9ff] hover:-translate-y-0.5 transition-all cursor-pointer"
                                >
                                    <i className={`fa-solid ${opt.icon} text-[#43ace9] text-[18px] mb-0.5`} />
                                    <span className="text-[17px] font-bold text-[#23262f] leading-snug">
                                        {opt.title}
                                    </span>
                                    <span className="text-[13px] font-medium text-[#6b7280] leading-snug">
                                        {opt.subtitle}
                                    </span>
                                </button>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
