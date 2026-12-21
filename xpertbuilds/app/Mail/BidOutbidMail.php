<?php

namespace App\Mail;

use App\Models\Listing;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class BidOutbidMail extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(
        public Listing $listing,
        public float $newHighestBid,
        public string $bidderName = 'Bidder',
    ) {}

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: "You have been outbid on: {$this->listing->title}",
        );
    }

    public function content(): Content
    {
        return new Content(
            view: 'emails.bid-outbid',
        );
    }
}

