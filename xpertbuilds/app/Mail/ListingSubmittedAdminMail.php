<?php

namespace App\Mail;

use App\Models\Listing;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class ListingSubmittedAdminMail extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(
        public Listing $listing,
        public bool $isUpdate = false,
    ) {}

    public function envelope(): Envelope
    {
        $action = $this->isUpdate ? 'Changes Submitted' : 'New Listing Pending Approval';
        return new Envelope(
            subject: "[Admin] {$action}: {$this->listing->title}",
        );
    }

    public function content(): Content
    {
        return new Content(
            view: 'emails.listing_submitted_admin',
        );
    }
}

