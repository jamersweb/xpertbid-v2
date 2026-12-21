<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Order Confirmation</title>
</head>
<body style="margin:0;padding:0;background-color:#f8fafc;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#1e293b;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:32px 16px;">
        <tr>
            <td align="center">
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background:#ffffff;border-radius:16px;border:1px solid #e2e8f0;overflow:hidden;">
                    <tr>
                        <td style="padding:24px 28px;background:#23262F;color:#ffffff;">
                            <strong style="font-size:18px;">XpertBuilds Order Confirmation</strong>
                        </td>
                    </tr>
                    <tr>
                        <td style="padding:28px;">
                            <h1 style="margin:0 0 10px;font-size:20px;color:#0f172a;">Thank you, {{ $order->billing_name }}!</h1>
                            <p style="margin:0 0 18px;font-size:14px;line-height:1.6;color:#475569;">
                                Your order <strong>{{ $order->order_number }}</strong> has been received.
                            </p>
                            <div style="padding:14px 16px;background:#f8fafc;border-radius:12px;border:1px solid #e2e8f0;margin-bottom:20px;font-size:14px;">
                                <div><strong>Order #:</strong> {{ $order->order_number }}</div>
                                <div><strong>Total:</strong> {{ number_format((float) $order->total) }} PKR</div>
                                <div><strong>Payment Method:</strong> {{ strtoupper(str_replace('_', ' ', $order->payment_method)) }}</div>
                                <div><strong>Status:</strong> {{ ucfirst($order->status) }}</div>
                            </div>
                            <a href="{{ $trackUrl }}" style="display:inline-block;padding:12px 22px;background:#23262F;color:#ffffff;text-decoration:none;border-radius:10px;font-weight:600;font-size:14px;">
                                View / Track Order
                            </a>
                        </td>
                    </tr>
                    <tr>
                        <td style="padding:16px 28px;background:#f8fafc;border-top:1px solid #e2e8f0;font-size:12px;color:#94a3b8;">
                            XpertBuilds &middot; Properties, Home Renovation &amp; Builders
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>

