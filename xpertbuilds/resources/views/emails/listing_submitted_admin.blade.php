<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"><title>Admin Listing Review</title></head>
<body style="font-family: Arial, sans-serif; background:#f8fafc; margin:0; padding:24px; color:#1e293b;">
    <div style="max-width:600px; margin:0 auto; background:#ffffff; border-radius:16px; border:1px solid #e2e8f0; padding:28px;">
        <h2 style="margin:0 0 12px; color:#0f172a;">{{ $isUpdate ? 'Pending Listing Changes' : 'New Listing Pending Approval' }}</h2>
        <p style="margin:0 0 12px; font-size:14px; line-height:1.6;">
            <strong>Title:</strong> {{ $listing->title }}<br>
            <strong>Type:</strong> {{ ucfirst($listing->list_type) }}<br>
            <strong>Seller:</strong> {{ $listing->user?->name ?? 'Unknown' }} ({{ $listing->user?->email ?? '-' }})
        </p>
        <p style="margin:20px 0 0;">
            <a href="{{ route('admin.listings.approvals') }}" style="display:inline-block; background:#2563eb; color:#ffffff; text-decoration:none; padding:10px 18px; border-radius:10px; font-size:13px; font-weight:bold;">
                Review in Admin Panel
            </a>
        </p>
    </div>
</body>
</html>

