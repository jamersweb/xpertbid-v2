<?php

return [
    'clients' => [
        'xpertbuilds' => [
            'client_id' => env('SSO_CLIENT_XPERTBUILDS_ID', 'xpertbuilds'),
            'client_secret' => env('SSO_CLIENT_XPERTBUILDS_SECRET', ''),
            'hmac_secret' => env('SSO_CLIENT_XPERTBUILDS_HMAC_SECRET', ''),
            'redirect_uris' => array_values(array_filter(array_map(
                'trim',
                explode(',', (string) env(
                    'SSO_CLIENT_XPERTBUILDS_REDIRECT_URIS',
                    'http://127.0.0.1:8001/sso/callback,http://localhost:8001/sso/callback,https://xpertbuilds.com/sso/callback,https://www.xpertbuilds.com/sso/callback'
                ))
            ))),
            'logout_redirect_uris' => array_values(array_filter(array_map(
                'trim',
                explode(',', (string) env(
                    'SSO_CLIENT_XPERTBUILDS_LOGOUT_REDIRECT_URIS',
                    'http://127.0.0.1:8001,http://localhost:8001,https://xpertbuilds.com,https://www.xpertbuilds.com'
                ))
            ))),
            'webhook_url' => env('SSO_CLIENT_XPERTBUILDS_WEBHOOK_URL', 'http://127.0.0.1:8001/api/sso/webhook'),
        ],
    ],
];

