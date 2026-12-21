<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"><title>Order Update</title></head>
<body style="font-family: Arial, sans-serif; background:#f8fafc; margin:0; padding:24px; color:#1e293b;">
    <div style="max-width:600px; margin:0 auto; background:#ffffff; border-radius:16px; border:1px solid #e2e8f0; padding:28px;">
        <h2 style="margin:0 0 12px; color:#0f172a;">Order {{ $order->order_number }} Updated</h2>
        <p style="margin:0 0 14px; font-size:14px; line-height:1.6;">
            Hi {{ $order->billing_name }},<br>
            Your order status has been updated:
        </p>
        <p style="margin:0 0 16px; font-size:14px; background:#f8fafc; border:1px solid #e2e8f0; border-radius:10px; padding:12px;">
            <strong>Order Status:</strong> {{ ucfirst($order->status) }}<br>
            <strong>Payment Status:</strong> {{ ucfirst($order->payment_status) }}<br>
            <strong>Total:</strong> {{ number_format($order->total) }} PKR
        </p>
        <p style="margin:20px 0 0;">
            <a href="{{ $trackUrl }}" style="display:inline-block; background:#23262F; color:#ffffff; text-decoration:none; padding:10px 18px; border-radius:10px; font-size:13px; font-weight:bold;">
                View Order Details
            </a>
        </p>
    </div>
</body>
</html>

