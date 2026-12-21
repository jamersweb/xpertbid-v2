<?php

namespace App\Mail;

use App\Models\Listing;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class AuctionResultMail extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(
        public Listing $listing,
        public string $audience, // 'winner' | 'loser' | 'seller'
        public string $result,   // 'awarded' | 'closed'
        public float $winningAmount = 0,
        public string $recipientName = 'User',
    ) {}

    public function envelope(): Envelope
    {
        $subject = match ($this->audience) {
            'winner' => "Congratulations! You won the auction: {$this->listing->title}",
            'seller' => $this->result === 'awarded'
                ? "Your auction has a winner: {$this->listing->title}"
                : "Your auction has ended: {$this->listing->title}",
            default => "Auction ended: {$this->listing->title}",
        };

        return new Envelope(subject: $subject);
    }

    public function content(): Content
    {
        return new Content(
            view: 'emails.auction-result',
        );
    }
}

