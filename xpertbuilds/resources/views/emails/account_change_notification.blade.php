<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"><title>Account Settings Updated</title></head>
<body style="font-family: Arial, sans-serif; background:#f8fafc; margin:0; padding:24px; color:#1e293b;">
    <div style="max-width:600px; margin:0 auto; background:#ffffff; border-radius:16px; border:1px solid #e2e8f0; padding:28px;">
        <h2 style="margin:0 0 12px; color:#0f172a;">
            {{ $changeType === 'address' ? 'Your Saved Address Was Updated' : 'Your Profile Details Were Updated' }}
        </h2>
        <p style="margin:0 0 16px; font-size:14px; line-height:1.6;">
            Hi {{ $user->name }},<br>
            This is a confirmation that your {{ $changeType === 'address' ? 'saved delivery address' : 'profile information' }} on XpertBuilds was updated on {{ now()->format('M d, Y h:i A') }}.
        </p>
        <p style="margin:0; font-size:12px; color:#64748b;">
            If you did not make this change, please contact XpertBuilds support immediately.
        </p>
    </div>
</body>
</html>

