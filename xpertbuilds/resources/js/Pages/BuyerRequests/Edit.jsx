import React from 'react';
import { Head } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import BuyerRequestForm from './Partials/BuyerRequestForm';

export default function Edit({ buyerRequest, categories = [] }) {
    return (
        <AppLayout title="Edit Request">
            <Head title={`Edit: ${buyerRequest.title} | XpertBuilds`} />
            <BuyerRequestForm
                pageTitle="Edit Request"
                isEdit
                categories={categories}
                initialData={buyerRequest}
                submitUrl={route('buyer-requests.update', buyerRequest.slug)}
                method="put"
                submitLabel="Save Changes"
                submittingLabel="Saving..."
            />
        </AppLayout>
    );
}
