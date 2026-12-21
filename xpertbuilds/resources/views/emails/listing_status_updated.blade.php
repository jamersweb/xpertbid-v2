<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"><title>Listing Status Updated</title></head>
<body style="font-family: Arial, sans-serif; background:#f8fafc; margin:0; padding:24px; color:#1e293b;">
    <div style="max-width:600px; margin:0 auto; background:#ffffff; border-radius:16px; border:1px solid #e2e8f0; padding:28px;">
        <h2 style="margin:0 0 12px; color:#0f172a;">
            @if($decision === 'approved')
                Your Listing Is Now Live!
            @elseif($decision === 'changes_approved')
                Your Listing Changes Are Live!
            @else
                Listing Approval Update
            @endif
        </h2>
        <p style="margin:0 0 16px; font-size:14px; line-height:1.6;">
            Hi {{ $listing->user?->name ?? 'Seller' }},<br>
            @if($decision === 'approved')
                Congratulations! Your listing <strong>{{ $listing->title }}</strong> has been approved and is now live on XpertBuilds.
            @elseif($decision === 'changes_approved')
                Your pending edits for <strong>{{ $listing->title }}</strong> have been approved and applied to the live listing.
            @else
                Your listing <strong>{{ $listing->title }}</strong> was not approved at this time.
                @if($reason)
                    <br><strong>Reason:</strong> {{ $reason }}
                @endif
            @endif
        </p>
        <p style="margin:20px 0 0;">
            <a href="{{ $decision === 'rejected' ? route('my-listings') : route('product.show', $listing->slug) }}" style="display:inline-block; background:#23262F; color:#ffffff; text-decoration:none; padding:10px 18px; border-radius:10px; font-size:13px; font-weight:bold;">
                {{ $decision === 'rejected' ? 'Go to My Listings' : 'View Live Listing' }}
            </a>
        </p>
    </div>
</body>
</html>

