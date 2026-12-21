<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <title>Auction Result</title>
</head>
<body style="font-family: Arial, sans-serif; background-color: #f4f6f9; margin: 0; padding: 24px; color: #111827;">
    <div style="max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 16px; border: 1px solid #e5e7eb; padding: 28px;">
        @if($audience === 'winner')
            <h2 style="margin-top: 0; font-size: 20px; color: #059669;">Congratulations! You Won the Auction</h2>
            <p style="font-size: 14px; line-height: 1.6; color: #374151;">
                Hi {{ $recipientName }},
            </p>
            <p style="font-size: 14px; line-height: 1.6; color: #374151;">
                You placed the winning bid of <strong>{{ number_format($winningAmount) }} PKR</strong> for <strong>{{ $listing->title }}</strong>!
            </p>
            <p style="margin: 20px 0;">
                <a href="{{ url('/my-bids?status=won') }}" style="display: inline-block; background-color: #111827; color: #ffffff; text-decoration: none; padding: 12px 22px; border-radius: 10px; font-weight: bold; font-size: 14px;">
                    View Won Auction
                </a>
            </p>
        @elseif($audience === 'seller' && $result === 'awarded')
            <h2 style="margin-top: 0; font-size: 20px; color: #111827;">Your Auction Has a Winner!</h2>
            <p style="font-size: 14px; line-height: 1.6; color: #374151;">
                Hi {{ $recipientName }},
            </p>
            <p style="font-size: 14px; line-height: 1.6; color: #374151;">
                Your auction <strong>{{ $listing->title }}</strong> has ended and was awarded at <strong>{{ number_format($winningAmount) }} PKR</strong>.
            </p>
        @elseif($audience === 'seller')
            <h2 style="margin-top: 0; font-size: 20px; color: #111827;">Your Auction Has Ended</h2>
            <p style="font-size: 14px; line-height: 1.6; color: #374151;">
                Hi {{ $recipientName }},
            </p>
            <p style="font-size: 14px; line-height: 1.6; color: #374151;">
                Your auction <strong>{{ $listing->title }}</strong> has ended with no bids placed. You can relist or update its schedule from <strong>My Listings</strong>.
            </p>
        @else
            <h2 style="margin-top: 0; font-size: 20px; color: #111827;">Auction Ended</h2>
            <p style="font-size: 14px; line-height: 1.6; color: #374151;">
                Hi {{ $recipientName }},
            </p>
            <p style="font-size: 14px; line-height: 1.6; color: #374151;">
                The auction for <strong>{{ $listing->title }}</strong> has ended and was won by another bidder at <strong>{{ number_format($winningAmount) }} PKR</strong>.
            </p>
        @endif

        <p style="margin-top: 24px; font-size: 12px; color: #6b7280;">
            &mdash; XpertBuilds Team
        </p>
    </div>
</body>
</html>

