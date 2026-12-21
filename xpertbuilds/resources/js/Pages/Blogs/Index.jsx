import React from 'react';
import { Head, Link } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';

const truncateWords = (str = '', limit = 15) => {
    if (!str) return '';
    const words = str.trim().split(/\s+/);
    return words.length <= limit ? str : `${words.slice(0, limit).join(' ')}...`;
};

const stripHtml = (html = '') => (html ? html.replace(/<[^>]*>/g, '') : '');

const truncateChars = (str = '', limit = 120) => {
    if (!str) return '';
    return str.length <= limit ? str : `${str.slice(0, limit)}...`;
};

export default function Index({ blogs }) {
    const items = blogs?.data || [];
    const links = blogs?.links || [];

    return (
        <AppLayout title="Blogs">
            <Head>
                <title>Blogs | XpertBuilds</title>
                <meta
                    name="description"
                    content="Stay updated with the latest news, guides, and stories from XpertBuilds."
                />
            </Head>

            <div className="bg-[#F7F8F9] min-h-screen py-12">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="text-center mb-12">
                        <h1 className="text-4xl sm:text-5xl font-extrabold text-[#23262F] tracking-tight mb-3">
                            Our Blogs
                        </h1>
                        <p className="text-base sm:text-lg text-slate-500 max-w-2xl mx-auto">
                            Discover insights, tips, and stories about properties, home renovation, builders, and auctions.
                        </p>
                    </div>

                    {items.length === 0 ? (
                        <div className="text-center py-16 bg-white rounded-3xl shadow-xs border border-[#ECEFF2] px-4">
                            <div className="mb-3 text-slate-300">
                                <i className="fa-solid fa-newspaper text-6xl" aria-hidden="true" />
                            </div>
                            <h3 className="text-xl font-bold text-[#23262F] mb-1">No Blogs Found</h3>
                            <p className="text-sm text-slate-500">
                                Stay tuned! We&apos;ll be posting interesting content soon.
                            </p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-10">
                            {items.map((blog) => {
                                const displayTitle = truncateWords(blog?.title || '', 15);
                                const displayExcerpt = truncateChars(stripHtml(blog?.content || ''), 120);
                                const imgSrc = blog?.image
                                    ? blog.image.startsWith('http')
                                        ? blog.image
                                        : `/${encodeURI(blog.image)}`
                                    : '/assets/images/newwban1.webp';

                                return (
                                    <article
                                        key={blog.id}
                                        className="group bg-white rounded-3xl overflow-hidden shadow-xs border border-[#ECEFF2] hover:-translate-y-1.5 hover:shadow-xl transition-all duration-300 flex flex-col"
                                    >
                                        <Link href={route('blogs.show', blog.slug)} className="block relative h-[220px] overflow-hidden">
                                            <img
                                                src={imgSrc}
                                                alt={blog.title}
                                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                                                loading="lazy"
                                            />
                                            <span className="absolute top-3 left-3 px-3.5 py-1.5 bg-white/95 rounded-full shadow-sm text-xs font-bold text-[#43ACE9]">
                                                {new Date(blog.created_at).toLocaleDateString(undefined, {
                                                    month: 'short',
                                                    day: 'numeric',
                                                    year: 'numeric',
                                                })}
                                            </span>
                                        </Link>

                                        <div className="p-6 flex flex-col flex-1">
                                            <Link href={route('blogs.show', blog.slug)} className="block mb-3">
                                                <h2 className="text-xl font-bold text-[#23262F] leading-snug group-hover:text-[#43ACE9] transition-colors">
                                                    {displayTitle}
                                                </h2>
                                            </Link>

                                            <p className="text-sm text-slate-500 leading-relaxed mb-5 flex-1">
                                                {displayExcerpt}
                                            </p>

                                            <Link
                                                href={route('blogs.show', blog.slug)}
                                                className="inline-flex items-center gap-2 self-start rounded-full bg-[#23262F] hover:bg-[#43ACE9] text-white px-5 py-2 text-xs font-bold transition-colors"
                                            >
                                                <span>Read More</span>
                                                <i className="fa-solid fa-arrow-right text-[11px]" aria-hidden="true" />
                                            </Link>
                                        </div>
                                    </article>
                                );
                            })}
                        </div>
                    )}

                    {links.length > 3 && (
                        <div className="flex flex-wrap justify-center gap-2 mt-8">
                            {links.map((link, idx) => (
                                <Link
                                    key={idx}
                                    href={link.url || '#'}
                                    preserveScroll
                                    className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-colors ${
                                        link.active
                                            ? 'bg-[#23262F] text-white'
                                            : link.url
                                                ? 'bg-white border border-slate-200 text-[#23262F] hover:bg-slate-50'
                                                : 'bg-slate-100 text-slate-400 pointer-events-none'
                                    }`}
                                    dangerouslySetInnerHTML={{ __html: link.label }}
                                />
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </AppLayout>
    );
}

