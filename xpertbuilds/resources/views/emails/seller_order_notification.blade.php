<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"><title>New Order Received</title></head>
<body style="font-family: Arial, sans-serif; background:#f8fafc; margin:0; padding:24px; color:#1e293b;">
    <div style="max-width:600px; margin:0 auto; background:#ffffff; border-radius:16px; border:1px solid #e2e8f0; padding:28px;">
        <h2 style="margin:0 0 12px; color:#0f172a;">New Order Received ({{ $order->order_number }})</h2>
        <p style="margin:0 0 14px; font-size:14px; line-height:1.6;">
            Hi {{ $seller->name }},<br>
            You have received a new order from <strong>{{ $order->billing_name }}</strong> ({{ $order->shipping_city ?: $order->billing_city }}, {{ $order->shipping_country ?: $order->billing_country }}).
        </p>
        <table style="width:100%; border-collapse:collapse; margin:16px 0; font-size:13px;">
            <thead>
                <tr style="border-bottom:1px solid #e2e8f0; text-align:left;">
                    <th style="padding:8px 0;">Item</th>
                    <th style="padding:8px 0;">Qty</th>
                    <th style="padding:8px 0; text-align:right;">Subtotal</th>
                </tr>
            </thead>
            <tbody>
                @foreach($sellerItems as $item)
                <tr style="border-bottom:1px solid #f1f5f9;">
                    <td style="padding:8px 0;">{{ $item->listing?->title ?? 'Listing' }}@if($item->variation_name) ({{ $item->variation_name }})@endif</td>
                    <td style="padding:8px 0;">{{ $item->quantity }}</td>
                    <td style="padding:8px 0; text-align:right;">{{ number_format($item->subtotal) }} PKR</td>
                </tr>
                @endforeach
            </tbody>
        </table>
        <p style="margin:0; font-size:13px; color:#475569;">
            <strong>Payment Method:</strong> {{ $order->payment_method === 'bank_transfer' ? 'Bank Transfer' : 'Cash on Delivery' }}
        </p>
    </div>
</body>
</html>

