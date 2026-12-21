import React from 'react';
import { Link, usePage } from '@inertiajs/react';

export default function Footer() {
    const { sso } = usePage().props;
    const xpertbidUrl = (sso?.xpertbidUrl || 'https://xpertbid.com').replace(/\/$/, '');

    const knowUsLinks = [
        { label: 'FAQ', href: `${xpertbidUrl}/faq` },
        { label: 'Blogs', href: '/blogs', internal: true },
        { label: 'Track Order', href: '/track-order', internal: true },
        { label: 'About Us', href: `${xpertbidUrl}/about` },
        { label: 'About Our Partners', href: `${xpertbidUrl}/about-our-partners` },
        { label: 'Contact Us', href: `${xpertbidUrl}/contact` },
    ];

    const policyLinks = [
        { label: 'Refund Policy', href: `${xpertbidUrl}/refund-policy` },
        { label: 'Shipping Policy', href: `${xpertbidUrl}/shipping-policy` },
        { label: 'Seller Policy', href: `${xpertbidUrl}/seller-policy` },
        { label: 'Privacy Policy', href: `${xpertbidUrl}/privacy-policy` },
        { label: 'Terms & Conditions', href: `${xpertbidUrl}/terms-and-conditions` },
    ];

    return (
        <footer className="bg-white border-t border-gray-200 pt-12 pb-24 md:pb-12">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-10">
                    {/* Column 1: Logo + Description + Socials */}
                    <div>
                        <Link href="/" className="inline-block -mt-4 mb-1.5" style={{ marginLeft: '-10px' }}>
                            <img
                                src="/assets/images/xpertbuildlogo.png"
                                alt="XpertBuilds Logo"
                                className="h-12 sm:h-13 w-auto object-contain object-left"
                            />
                        </Link>
                        <p className="text-base text-gray-600 leading-relaxed max-w-sm">
                            XpertBuilds is your all-in-one smart marketplace ecosystem, bringing together verified properties, home building, renovation services, and buyer requests. We connect buyers and sellers through a transparent, secure, and seamless experience.
                        </p>
                        <div className="flex items-center gap-6 mt-5 text-xl text-[#4da1e4]">
                            <a
                                href="https://www.instagram.com/xpert_bid?igsh=NWFqcmh5eTgwOWpq"
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label="Follow XpertBuilds on Instagram"
                                className="hover:opacity-80 transition-opacity"
                            >
                                <i className="fa-brands fa-instagram" aria-hidden="true"></i>
                            </a>
                            <a
                                href="https://www.linkedin.com/company/xpertbid/"
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label="Follow XpertBuilds on LinkedIn"
                                className="hover:opacity-80 transition-opacity"
                            >
                                <i className="fa-brands fa-linkedin" aria-hidden="true"></i>
                            </a>
                            <a
                                href="https://www.facebook.com/share/18qvrpo3uW/?mibextid=wwXIfr"
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label="Follow XpertBuilds on Facebook"
                                className="hover:opacity-80 transition-opacity"
                            >
                                <i className="fa-brands fa-facebook" aria-hidden="true"></i>
                            </a>
                        </div>
                    </div>

                    {/* Column 2: Get To Know Us */}
                    <div className="lg:pl-8 pt-1">
                        <p className="text-lg font-bold text-gray-900 mb-4 leading-none">Get To Know Us</p>
                        <ul className="space-y-3.5 text-base text-gray-600">
                            {knowUsLinks.map((item) => (
                                <li key={item.label}>
                                    {item.internal ? (
                                        <Link href={item.href} className="hover:text-gray-900 transition-colors">
                                            {item.label}
                                        </Link>
                                    ) : (
                                        <a href={item.href} className="hover:text-gray-900 transition-colors">
                                            {item.label}
                                        </a>
                                    )}
                                </li>
                            ))}
                        </ul>
                    </div>

                    {/* Column 3: Policies */}
                    <div className="lg:pl-8 lg:pt-9">
                        <ul className="space-y-3.5 text-base text-gray-600">
                            {policyLinks.map((item) => (
                                <li key={item.label}>
                                    <a href={item.href} className="hover:text-gray-900 transition-colors">
                                        {item.label}
                                    </a>
                                </li>
                            ))}
                        </ul>
                    </div>
                </div>
            </div>

            {/* Floating WhatsApp Button */}
            <a
                href="https://wa.me/923022113202"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Contact us on WhatsApp"
                className="fixed bottom-20 md:bottom-6 right-5 z-40 h-13 w-13 rounded-full bg-[#25D366] text-white shadow-lg hover:scale-105 flex items-center justify-center text-3xl transition-transform"
            >
                <i className="fa-brands fa-whatsapp" aria-hidden="true"></i>
            </a>
        </footer>
    );
}
