import React from 'react';
import { Head } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import BuyerRequestForm from './Partials/BuyerRequestForm';

export default function Create({ categories = [] }) {
    return (
        <AppLayout title="Create New Request">
            <Head title="Create New Request | XpertBuilds" />
            <BuyerRequestForm
                pageTitle="Create New Request"
                categories={categories}
                submitUrl={route('buyer-requests.store')}
                method="post"
                submitLabel="Publish Request"
                submittingLabel="Publishing..."
            />
        </AppLayout>
    );
}
