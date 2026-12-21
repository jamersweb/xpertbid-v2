import React from 'react';
import { Head, Link } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';

export default function Show({ blog }) {
    const blogTitle = blog?.meta_title || blog?.title || 'Blog';
    const blogDescription = blog?.meta_description || 'Read more on the XpertBuilds blog.';
    const blogImageSrc = blog?.image
        ? blog.image.startsWith('http')
            ? blog.image
            : `/${encodeURI(blog.image)}`
        : '';
    const publishedAt = blog?.created_at
        ? new Date(blog.created_at).toLocaleDateString(undefined, {
              month: 'long',
              day: 'numeric',
              year: 'numeric',
          })
        : '';
    const shareUrl = typeof window !== 'undefined' ? window.location.href : '';
    const canonicalUrl = blog?.canonical_url?.trim() || shareUrl;

    const notify = (message, type = 'success') => {
        if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('xb-toast', { detail: { type, message } }));
        }
    };

    const copyShareLink = async () => {
        if (typeof window === 'undefined') return false;
        try {
            if (navigator?.clipboard?.writeText) {
                await navigator.clipboard.writeText(shareUrl);
                return true;
            }
        } catch {
            // fallback
        }
        return false;
    };

    const handleCopyLink = async () => {
        const ok = await copyShareLink();
        notify(ok ? 'Blog link copied!' : 'Unable to copy link.', ok ? 'success' : 'error');
    };

    const handleInstagramShare = async () => {
        const ok = await copyShareLink();
        window.open('https://www.instagram.com/', '_blank', 'noopener,noreferrer');
        notify(ok ? 'Link copied! Paste it on Instagram.' : 'Instagram opened.');
    };

    return (
        <AppLayout title={blog?.title || 'Blog'}>
            <Head>
                <title>{`${blogTitle} | XpertBuilds Blog`}</title>
                <meta name="description" content={blogDescription} />
                {canonicalUrl && <link rel="canonical" href={canonicalUrl} />}
            </Head>

            {blog?.schema_markup && (
                <script
                    type="application/ld+json"
                    dangerouslySetInnerHTML={{ __html: blog.schema_markup }}
                />
            )}

            <div className="bg-white min-h-screen pb-16">
                {blogImageSrc && (
                    <div className="w-full overflow-hidden bg-slate-100 max-h-[540px]">
                        <img
                            src={blogImageSrc}
                            alt={blog.title}
                            className="w-full h-full min-h-[280px] max-h-[540px] object-cover"
                        />
                    </div>
                )}

                <div className="max-w-4xl mx-auto px-4 sm:px-6 pt-8">
                    <Link
                        href={route('blogs.index')}
                        className="inline-flex items-center gap-2 text-sm font-semibold text-slate-500 hover:text-[#23262F] mb-5"
                    >
                        <i className="fa-solid fa-arrow-left text-xs" aria-hidden="true" />
                        <span>Back to Blogs</span>
                    </Link>

                    <h1 className="text-3xl sm:text-4xl font-extrabold text-[#23262F] leading-tight mb-3">
                        {blog.title}
                    </h1>

                    {publishedAt && (
                        <div className="text-sm text-slate-500 mb-8 pb-6 border-b border-slate-100">
                            Published on <span className="font-semibold text-[#23262F]">{publishedAt}</span>
                        </div>
                    )}

                    <div
                        className="prose prose-slate max-w-none prose-headings:font-bold prose-a:text-[#43ACE9] leading-relaxed"
                        dangerouslySetInnerHTML={{ __html: blog.content || '' }}
                    />

                    {/* Share this article */}
                    <div className="mt-12 rounded-2xl bg-[#F7F8F9] border border-[#ECEFF2] p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                        <div>
                            <h3 className="text-base font-bold text-[#23262F]">Share this article</h3>
                            <p className="text-xs text-slate-500">Spread the word with your network</p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2.5">
                            <a
                                href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="h-10 w-10 rounded-full bg-[#1877F2] text-white flex items-center justify-center hover:opacity-90"
                                aria-label="Share on Facebook"
                            >
                                <i className="fa-brands fa-facebook-f" />
                            </a>
                            <a
                                href={`https://twitter.com/intent/tweet?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(blog.title)}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="h-10 w-10 rounded-full bg-black text-white flex items-center justify-center hover:opacity-90"
                                aria-label="Share on X"
                            >
                                <i className="fa-brands fa-x-twitter" />
                            </a>
                            <a
                                href={`https://wa.me/?text=${encodeURIComponent(`${blog.title} ${shareUrl}`)}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="h-10 w-10 rounded-full bg-[#25D366] text-white flex items-center justify-center hover:opacity-90"
                                aria-label="Share on WhatsApp"
                            >
                                <i className="fa-brands fa-whatsapp" />
                            </a>
                            <button
                                type="button"
                                onClick={handleInstagramShare}
                                className="h-10 w-10 rounded-full bg-gradient-to-tr from-amber-500 via-rose-500 to-purple-600 text-white flex items-center justify-center hover:opacity-90 cursor-pointer"
                                aria-label="Share on Instagram"
                            >
                                <i className="fa-brands fa-instagram" />
                            </button>
                            <button
                                type="button"
                                onClick={handleCopyLink}
                                className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 bg-white hover:bg-slate-50 px-4 h-10 text-xs font-bold text-[#23262F] cursor-pointer"
                            >
                                <i className="fa-regular fa-copy" />
                                <span>Copy Link</span>
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}

