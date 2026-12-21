<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"><title>Featured Listing Activated</title></head>
<body style="font-family: Arial, sans-serif; background:#f8fafc; margin:0; padding:24px; color:#1e293b;">
    <div style="max-width:600px; margin:0 auto; background:#ffffff; border-radius:16px; border:1px solid #e2e8f0; padding:28px;">
        <h2 style="margin:0 0 12px; color:#0f172a;">Your Listing Is Now Featured!</h2>
        <p style="margin:0 0 14px; font-size:14px; line-height:1.6;">
            Hi {{ $order->billing_name }},<br>
            Your listing <strong>{{ $listing->title }}</strong> is now featured on XpertBuilds for <strong>{{ $durationDays }} days</strong>.
        </p>
        <p style="margin:0 0 16px; font-size:13px; color:#475569;">
            <strong>Order #:</strong> {{ $order->order_number }}<br>
            <strong>Featured Until:</strong> {{ $listing->featured_until?->format('M d, Y h:i A') ?? 'Active' }}
        </p>
        <p style="margin:20px 0 0;">
            <a href="{{ route('product.show', $listing->slug) }}" style="display:inline-block; background:#23262F; color:#ffffff; text-decoration:none; padding:10px 18px; border-radius:10px; font-size:13px; font-weight:bold;">
                View Featured Listing
            </a>
        </p>
    </div>
</body>
</html>

