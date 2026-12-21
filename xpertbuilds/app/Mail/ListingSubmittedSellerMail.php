<?php

namespace App\Mail;

use App\Models\Listing;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class ListingSubmittedSellerMail extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(
        public Listing $listing,
        public bool $isUpdate = false,
    ) {}

    public function envelope(): Envelope
    {
        $action = $this->isUpdate ? 'Updated' : 'Submitted';
        return new Envelope(
            subject: "Listing {$action}: {$this->listing->title} | XpertBuilds",
        );
    }

    public function content(): Content
    {
        return new Content(
            view: 'emails.listing_submitted_seller',
        );
    }
}

