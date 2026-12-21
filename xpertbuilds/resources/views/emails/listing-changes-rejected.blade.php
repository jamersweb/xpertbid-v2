<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <title>Listing Update Status</title>
</head>
<body style="font-family: Arial, sans-serif; background-color: #f4f6f9; margin: 0; padding: 24px; color: #111827;">
    <div style="max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 16px; border: 1px solid #e5e7eb; padding: 28px;">
        <h2 style="margin-top: 0; font-size: 20px; color: #111827;">Your Listing Edits Were Not Applied</h2>

        <p style="font-size: 14px; line-height: 1.6; color: #374151;">
            Hi {{ $listing->user?->name ?? 'Seller' }},
        </p>

        <p style="font-size: 14px; line-height: 1.6; color: #374151;">
            The recent changes you submitted for your listing <strong>{{ $listing->title }}</strong> could not be approved at this time, so those edits were not applied.
        </p>

        @if(!empty($reason))
            <div style="background-color: #fef2f2; border: 1px solid #fecaca; border-radius: 10px; padding: 12px 16px; margin: 16px 0;">
                <p style="margin: 0; font-size: 13px; color: #991b1b;">
                    <strong>Reason:</strong> {{ $reason }}
                </p>
            </div>
        @endif

        <p style="font-size: 14px; line-height: 1.6; color: #374151;">
            Your listing <strong>remains live on XpertBuilds</strong> with its previous approved details. You can review and submit updated edits anytime from <strong>My Listings</strong>.
        </p>

        <p style="margin-top: 24px; font-size: 12px; color: #6b7280;">
            &mdash; XpertBuilds Team
        </p>
    </div>
</body>
</html>

