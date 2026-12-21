<?php

use App\Http\Controllers\Auth\SsoClientController;
use Illuminate\Support\Facades\Route;

Route::post('/sso/webhook', [SsoClientController::class, 'webhook'])
    ->name('sso.webhook');

