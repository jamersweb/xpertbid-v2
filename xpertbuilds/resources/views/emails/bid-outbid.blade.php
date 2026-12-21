<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <title>Outbid Notification</title>
</head>
<body style="font-family: Arial, sans-serif; background-color: #f4f6f9; margin: 0; padding: 24px; color: #111827;">
    <div style="max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 16px; border: 1px solid #e5e7eb; padding: 28px;">
        <h2 style="margin-top: 0; font-size: 20px; color: #111827;">You Have Been Outbid!</h2>

        <p style="font-size: 14px; line-height: 1.6; color: #374151;">
            Hi {{ $bidderName }},
        </p>

        <p style="font-size: 14px; line-height: 1.6; color: #374151;">
            Another bidder has placed a higher bid of <strong>{{ number_format($newHighestBid) }} PKR</strong> on <strong>{{ $listing->title }}</strong>.
        </p>

        <p style="margin: 20px 0;">
            <a href="{{ url('/product/' . $listing->slug) }}" style="display: inline-block; background-color: #111827; color: #ffffff; text-decoration: none; padding: 12px 22px; border-radius: 10px; font-weight: bold; font-size: 14px;">
                Place a Higher Bid
            </a>
        </p>

        <p style="margin-top: 24px; font-size: 12px; color: #6b7280;">
            &mdash; XpertBuilds Team
        </p>
    </div>
</body>
</html>

