import React, { useEffect, useRef, useState } from 'react';
import { Head, router, usePage } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import UserAvatar from '@/Components/UserAvatar';
import GoogleLocationPicker from '@/Components/GoogleLocationPicker';
import ConfirmModal from '@/Components/ConfirmModal';

const TABS = [
    { id: 'profile', label: 'My Profile', icon: 'fa-regular fa-user' },
    { id: 'address', label: 'Address', icon: 'fa-solid fa-location-dot' },
];

export default function ProfileEdit({ userProfile }) {
    const { errors = {}, flash = {} } = usePage().props;
    const url = usePage().url;

    const getInitialTab = () => {
        if (typeof window !== 'undefined') {
            const params = new URLSearchParams(window.location.search);
            if (params.get('tab') === 'address') return 'address';
        }
        return 'profile';
    };

    const [activeTab, setActiveTab] = useState(getInitialTab);

    useEffect(() => {
        const query = url.includes('?') ? url.split('?')[1] : '';
        const params = new URLSearchParams(query);
        if (params.get('tab') === 'address') {
            setActiveTab('address');
        } else if (params.get('tab') === 'profile') {
            setActiveTab('profile');
        }
    }, [url]);

    // Profile state
    const fileInputRef = useRef(null);
    const [profileForm, setProfileForm] = useState({
        name: userProfile?.name || '',
        email: userProfile?.email || '',
        phone: userProfile?.phone || '',
    });
    const [avatarPreview, setAvatarPreview] = useState(userProfile?.profile_pic || '');
    const [avatarFile, setAvatarFile] = useState(null);
    const [removeAvatar, setRemoveAvatar] = useState(false);
    const [savingProfile, setSavingProfile] = useState(false);

    // Address state
    const [addressForm, setAddressForm] = useState({
        address: userProfile?.address || '',
        country: userProfile?.country || 'Pakistan',
        state: userProfile?.state || '',
        city: userProfile?.city || '',
        area: userProfile?.area || '',
        latitude: userProfile?.latitude ?? '',
        longitude: userProfile?.longitude ?? '',
        map_url: userProfile?.map_url || '',
    });
    const [savingAddress, setSavingAddress] = useState(false);

    // Delete account confirm modal
    const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
    const [deletingAccount, setDeletingAccount] = useState(false);

    const handleAvatarChange = (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setAvatarFile(file);
        setRemoveAvatar(false);
        setAvatarPreview(URL.createObjectURL(file));
    };

    const handleRemoveAvatar = () => {
        setAvatarFile(null);
        setAvatarPreview('');
        setRemoveAvatar(true);
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
    };

    const handleProfileSubmit = (e) => {
        e.preventDefault();
        setSavingProfile(true);

        const fd = new FormData();
        fd.append('name', profileForm.name);
        fd.append('email', profileForm.email || '');
        fd.append('phone', profileForm.phone || '');
        if (removeAvatar) {
            fd.append('remove_profile_pic', '1');
        }
        if (avatarFile) {
            fd.append('profile_pic', avatarFile);
        }

        router.post(route('profile.update.details'), fd, {
            forceFormData: true,
            preserveScroll: true,
            onFinish: () => setSavingProfile(false),
        });
    };

    const handleAddressSubmit = (e) => {
        e.preventDefault();
        setSavingAddress(true);

        router.post(route('profile.address.update'), addressForm, {
            preserveScroll: true,
            onFinish: () => setSavingAddress(false),
        });
    };

    const handleDeleteAccount = () => {
        setDeletingAccount(true);
        router.delete(route('profile.destroy'), {
            onFinish: () => {
                setDeletingAccount(false);
                setDeleteConfirmOpen(false);
            },
        });
    };

    return (
        <AppLayout title="Account Settings">
            <Head title="Account Settings" />
            <div className="bg-[#F8FAFC] min-h-[calc(100vh-80px)] py-8 sm:py-12">
                <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="mb-7">
                        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#23262F] tracking-tight">
                            Account Settings
                        </h1>
                        <p className="text-sm text-[#777E90] mt-1">
                            Manage your personal profile and saved delivery address.
                        </p>
                    </div>

                    {flash?.success && (
                        <div className="mb-6 rounded-2xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm font-medium text-emerald-800">
                            {flash.success}
                        </div>
                    )}

                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                        {/* Left Sidebar */}
                        <aside className="lg:col-span-3 bg-white rounded-3xl border border-gray-100 p-4 shadow-sm">
                            <p className="px-3 pb-2 text-[11px] font-bold uppercase tracking-wider text-[#777E90]">
                                User Settings
                            </p>
                            <nav className="flex lg:flex-col gap-1.5 overflow-x-auto">
                                {TABS.map((tab) => {
                                    const active = activeTab === tab.id;
                                    return (
                                        <button
                                            key={tab.id}
                                            type="button"
                                            onClick={() => setActiveTab(tab.id)}
                                            className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                                                active
                                                    ? 'bg-[#23262F] text-white'
                                                    : 'text-[#23262F] hover:bg-gray-50'
                                            }`}
                                        >
                                            <i className={`${tab.icon} w-4 text-center`} />
                                            <span>{tab.label}</span>
                                        </button>
                                    );
                                })}
                            </nav>
                        </aside>

                        {/* Right Content */}
                        <div className="lg:col-span-9 space-y-6">
                            {activeTab === 'profile' && (
                                <>
                                    <form
                                        onSubmit={handleProfileSubmit}
                                        className="bg-white rounded-3xl border border-gray-100 p-6 sm:p-8 shadow-sm space-y-6"
                                    >
                                        <div>
                                            <h2 className="text-lg font-extrabold text-[#23262F]">
                                                My Profile
                                            </h2>
                                            <p className="text-xs text-[#777E90] mt-0.5">
                                                Update your profile photo, name, email, and contact number.
                                            </p>
                                        </div>

                                        {/* Avatar Row */}
                                        <div className="flex flex-wrap items-center gap-4 pb-4 border-b border-gray-100">
                                            <UserAvatar
                                                src={avatarPreview}
                                                name={profileForm.name || userProfile?.name}
                                                sizeClass="h-20 w-20"
                                                textSizeClass="text-2xl"
                                            />
                                            <div className="space-y-2">
                                                <div className="flex flex-wrap items-center gap-2">
                                                    <input
                                                        ref={fileInputRef}
                                                        type="file"
                                                        accept="image/*"
                                                        onChange={handleAvatarChange}
                                                        className="hidden"
                                                    />
                                                    <button
                                                        type="button"
                                                        onClick={() => fileInputRef.current?.click()}
                                                        className="px-4 py-2 rounded-xl bg-[#23262F] hover:bg-black text-white text-xs font-bold transition-colors cursor-pointer"
                                                    >
                                                        Upload Photo
                                                    </button>
                                                    {avatarPreview && (
                                                        <button
                                                            type="button"
                                                            onClick={handleRemoveAvatar}
                                                            className="px-4 py-2 rounded-xl border border-gray-200 hover:bg-gray-50 text-xs font-bold text-rose-600 transition-colors cursor-pointer"
                                                        >
                                                            Remove
                                                        </button>
                                                    )}
                                                </div>
                                                <p className="text-[11px] text-[#777E90]">
                                                    JPG, PNG or WEBP up to 4MB.
                                                </p>
                                                {errors.profile_pic && (
                                                    <p className="text-xs text-rose-600">{errors.profile_pic}</p>
                                                )}
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                            <div className="sm:col-span-2">
                                                <label className="block text-xs font-semibold text-[#23262F] mb-1.5">
                                                    Full Name *
                                                </label>
                                                <input
                                                    type="text"
                                                    required
                                                    value={profileForm.name}
                                                    onChange={(e) =>
                                                        setProfileForm((p) => ({ ...p, name: e.target.value }))
                                                    }
                                                    className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm focus:border-[#3B82F6] focus:ring-0"
                                                />
                                                {errors.name && (
                                                    <p className="text-xs text-rose-600 mt-1">{errors.name}</p>
                                                )}
                                            </div>

                                            <div>
                                                <label className="block text-xs font-semibold text-[#23262F] mb-1.5">
                                                    Email Address
                                                </label>
                                                <input
                                                    type="email"
                                                    value={profileForm.email}
                                                    onChange={(e) =>
                                                        setProfileForm((p) => ({ ...p, email: e.target.value }))
                                                    }
                                                    className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm focus:border-[#3B82F6] focus:ring-0"
                                                    placeholder="you@example.com"
                                                />
                                                {errors.email && (
                                                    <p className="text-xs text-rose-600 mt-1">{errors.email}</p>
                                                )}
                                            </div>

                                            <div>
                                                <label className="block text-xs font-semibold text-[#23262F] mb-1.5">
                                                    Phone Number
                                                </label>
                                                <input
                                                    type="tel"
                                                    value={profileForm.phone}
                                                    onChange={(e) =>
                                                        setProfileForm((p) => ({ ...p, phone: e.target.value }))
                                                    }
                                                    className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm focus:border-[#3B82F6] focus:ring-0"
                                                    placeholder="+92 300 1234567"
                                                />
                                                {errors.phone && (
                                                    <p className="text-xs text-rose-600 mt-1">{errors.phone}</p>
                                                )}
                                            </div>
                                        </div>

                                        <div className="flex justify-end pt-2">
                                            <button
                                                type="submit"
                                                disabled={savingProfile}
                                                className="px-6 py-3 rounded-xl bg-[#23262F] hover:bg-black text-white text-xs font-bold transition-colors disabled:opacity-60 cursor-pointer"
                                            >
                                                {savingProfile ? 'Saving...' : 'Save Changes'}
                                            </button>
                                        </div>
                                    </form>

                                    {/* Danger Zone: Delete Account */}
                                    <div className="bg-white rounded-3xl border border-rose-100 p-6 sm:p-8 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                                        <div>
                                            <h3 className="text-base font-extrabold text-rose-700">
                                                Delete Account
                                            </h3>
                                            <p className="text-xs text-[#777E90] mt-1">
                                                Permanently remove your account and profile access from XpertBuilds.
                                            </p>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() => setDeleteConfirmOpen(true)}
                                            className="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition-colors shrink-0 cursor-pointer"
                                        >
                                            Delete my account
                                        </button>
                                    </div>
                                </>
                            )}

                            {activeTab === 'address' && (
                                <form
                                    onSubmit={handleAddressSubmit}
                                    className="bg-white rounded-3xl border border-gray-100 p-6 sm:p-8 shadow-sm space-y-5"
                                >
                                    <div>
                                        <h2 className="text-lg font-extrabold text-[#23262F]">
                                            Saved Address
                                        </h2>
                                        <p className="text-xs text-[#777E90] mt-0.5">
                                            This address automatically pre-fills Checkout, Sell Listing, and Buyer Request forms.
                                        </p>
                                    </div>

                                    <GoogleLocationPicker
                                        value={{
                                            address: addressForm.address,
                                            country: addressForm.country,
                                            state: addressForm.state,
                                            city: addressForm.city,
                                            area: addressForm.area,
                                            latitude: addressForm.latitude,
                                            longitude: addressForm.longitude,
                                            map_url: addressForm.map_url,
                                        }}
                                        onChange={(loc) => {
                                            setAddressForm((prev) => ({
                                                ...prev,
                                                address: loc.address ?? prev.address,
                                                country: loc.country || prev.country,
                                                state: loc.state ?? prev.state,
                                                city: loc.city ?? prev.city,
                                                area: loc.area ?? prev.area,
                                                latitude: loc.latitude ?? prev.latitude,
                                                longitude: loc.longitude ?? prev.longitude,
                                                map_url: loc.map_url ?? prev.map_url,
                                            }));
                                        }}
                                        error={errors.address}
                                    />

                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                        <div className="sm:col-span-2">
                                            <label className="block text-xs font-semibold text-[#23262F] mb-1.5">
                                                Street Address *
                                            </label>
                                            <input
                                                type="text"
                                                required
                                                value={addressForm.address}
                                                onChange={(e) =>
                                                    setAddressForm((p) => ({ ...p, address: e.target.value }))
                                                }
                                                className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm focus:border-[#3B82F6] focus:ring-0"
                                                placeholder="House #, Street, Sector / Society"
                                            />
                                        </div>

                                        <div>
                                            <label className="block text-xs font-semibold text-[#23262F] mb-1.5">
                                                City *
                                            </label>
                                            <input
                                                type="text"
                                                required
                                                value={addressForm.city}
                                                onChange={(e) =>
                                                    setAddressForm((p) => ({ ...p, city: e.target.value }))
                                                }
                                                className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm focus:border-[#3B82F6] focus:ring-0"
                                                placeholder="Lahore"
                                            />
                                            {errors.city && (
                                                <p className="text-xs text-rose-600 mt-1">{errors.city}</p>
                                            )}
                                        </div>

                                        <div>
                                            <label className="block text-xs font-semibold text-[#23262F] mb-1.5">
                                                State / Province
                                            </label>
                                            <input
                                                type="text"
                                                value={addressForm.state}
                                                onChange={(e) =>
                                                    setAddressForm((p) => ({ ...p, state: e.target.value }))
                                                }
                                                className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm focus:border-[#3B82F6] focus:ring-0"
                                                placeholder="Punjab"
                                            />
                                        </div>

                                        <div>
                                            <label className="block text-xs font-semibold text-[#23262F] mb-1.5">
                                                Country *
                                            </label>
                                            <input
                                                type="text"
                                                required
                                                value={addressForm.country}
                                                onChange={(e) =>
                                                    setAddressForm((p) => ({ ...p, country: e.target.value }))
                                                }
                                                className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm focus:border-[#3B82F6] focus:ring-0"
                                                placeholder="Pakistan"
                                            />
                                            {errors.country && (
                                                <p className="text-xs text-rose-600 mt-1">{errors.country}</p>
                                            )}
                                        </div>

                                        <div>
                                            <label className="block text-xs font-semibold text-[#23262F] mb-1.5">
                                                Area / Society
                                            </label>
                                            <input
                                                type="text"
                                                value={addressForm.area}
                                                onChange={(e) =>
                                                    setAddressForm((p) => ({ ...p, area: e.target.value }))
                                                }
                                                className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm focus:border-[#3B82F6] focus:ring-0"
                                                placeholder="DHA Phase 6"
                                            />
                                        </div>
                                    </div>

                                    <div className="flex justify-end pt-2">
                                        <button
                                            type="submit"
                                            disabled={savingAddress}
                                            className="px-6 py-3 rounded-xl bg-[#23262F] hover:bg-black text-white text-xs font-bold transition-colors disabled:opacity-60 cursor-pointer"
                                        >
                                            {savingAddress ? 'Saving...' : 'Save Address'}
                                        </button>
                                    </div>
                                </form>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            <ConfirmModal
                open={deleteConfirmOpen}
                title="Delete Your Account?"
                message="Are you sure you want to permanently delete your account? This action cannot be undone."
                confirmText="Yes, Delete Account"
                variant="danger"
                processing={deletingAccount}
                onConfirm={handleDeleteAccount}
                onCancel={() => !deletingAccount && setDeleteConfirmOpen(false)}
            />
        </AppLayout>
    );
}

