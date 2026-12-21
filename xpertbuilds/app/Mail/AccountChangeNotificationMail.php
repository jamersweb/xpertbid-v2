<?php

namespace App\Mail;

use App\Models\User;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class AccountChangeNotificationMail extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(
        public User $user,
        public string $changeType, // 'profile' | 'address'
    ) {}

    public function envelope(): Envelope
    {
        $what = $this->changeType === 'address' ? 'Saved Address Updated' : 'Profile Details Updated';

        return new Envelope(
            subject: "{$what} | XpertBuilds",
        );
    }

    public function content(): Content
    {
        return new Content(
            view: 'emails.account_change_notification',
        );
    }
}

