<?php

namespace App\Mail;

use App\Models\Listing;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class ListingStatusUpdatedMail extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(
        public Listing $listing,
        public string $decision, // 'approved' | 'rejected' | 'changes_approved'
        public ?string $reason = null,
    ) {}

    public function envelope(): Envelope
    {
        $label = match ($this->decision) {
            'approved' => 'Listing Approved',
            'changes_approved' => 'Listing Changes Approved',
            default => 'Listing Not Approved',
        };

        return new Envelope(
            subject: "{$label}: {$this->listing->title} | XpertBuilds",
        );
    }

    public function content(): Content
    {
        return new Content(
            view: 'emails.listing_status_updated',
        );
    }
}

