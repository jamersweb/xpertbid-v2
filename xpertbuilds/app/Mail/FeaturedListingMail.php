<?php

namespace App\Mail;

use App\Models\Listing;
use App\Models\Order;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class FeaturedListingMail extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(
        public Listing $listing,
        public Order $order,
        public int $durationDays = 7,
    ) {}

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: "Featured Listing Activated ({$this->durationDays} Days): {$this->listing->title}",
        );
    }

    public function content(): Content
    {
        return new Content(
            view: 'emails.featured_listing',
        );
    }
}

