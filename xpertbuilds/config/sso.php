<?php

return [
    'xpertbid_url' => rtrim((string) env('XPERTBID_URL', 'http://127.0.0.1:8000'), '/'),
    'client_id' => (string) env('XPERTBID_SSO_CLIENT_ID', 'xpertbuilds'),
    'client_secret' => (string) env('XPERTBID_SSO_CLIENT_SECRET', ''),
    'hmac_secret' => (string) env('XPERTBID_SSO_HMAC_SECRET', ''),
    'redirect_uri' => (string) env('XPERTBID_SSO_REDIRECT_URI', 'http://127.0.0.1:8001/sso/callback'),
];

