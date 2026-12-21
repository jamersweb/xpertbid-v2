<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>{{ $alertSubject }}</title>
</head>
<body style="margin:0;padding:0;background-color:#f8fafc;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#1e293b;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:32px 16px;">
        <tr>
            <td align="center">
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background:#ffffff;border-radius:16px;border:1px solid #e2e8f0;overflow:hidden;">
                    <tr>
                        <td style="padding:24px 28px;background:#23262F;color:#ffffff;">
                            <strong style="font-size:18px;letter-spacing:-0.01em;">XpertBuilds Reverse Marketplace</strong>
                        </td>
                    </tr>
                    <tr>
                        <td style="padding:28px;">
                            <h1 style="margin:0 0 12px;font-size:20px;color:#0f172a;">{{ $heading }}</h1>
                            <p style="margin:0 0 22px;font-size:15px;line-height:1.6;color:#475569;">{{ $messageLine }}</p>
                            @if($actionUrl)
                                <a href="{{ $actionUrl }}" style="display:inline-block;padding:12px 22px;background:#23262F;color:#ffffff;text-decoration:none;border-radius:10px;font-weight:600;font-size:14px;">
                                    {{ $actionText }}
                                </a>
                            @endif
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

