<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"><title>Listing {{ $isUpdate ? 'Updated' : 'Submitted' }}</title></head>
<body style="font-family: Arial, sans-serif; background:#f8fafc; margin:0; padding:24px; color:#1e293b;">
    <div style="max-width:600px; margin:0 auto; background:#ffffff; border-radius:16px; border:1px solid #e2e8f0; padding:28px;">
        <h2 style="margin:0 0 12px; color:#0f172a;">Listing {{ $isUpdate ? 'Update Submitted' : 'Submitted for Review' }}</h2>
        <p style="margin:0 0 16px; font-size:14px; line-height:1.6;">
            Hi {{ $listing->user?->name ?? 'Seller' }},<br>
            @if($isUpdate)
                Your updated changes for <strong>{{ $listing->title }}</strong> have been received and are queued for admin review. Your live listing remains active while changes are reviewed.
            @else
                Your listing <strong>{{ $listing->title }}</strong> has been submitted and is pending admin approval.
            @endif
        </p>
        <p style="margin:20px 0 0;">
            <a href="{{ route('my-listings') }}" style="display:inline-block; background:#23262F; color:#ffffff; text-decoration:none; padding:10px 18px; border-radius:10px; font-size:13px; font-weight:bold;">
                View My Listings
            </a>
        </p>
    </div>
</body>
</html>

