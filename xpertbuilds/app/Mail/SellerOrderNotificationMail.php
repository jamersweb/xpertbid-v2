<?php

namespace App\Mail;

use App\Models\Order;
use App\Models\User;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Collection;

class SellerOrderNotificationMail extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(
        public Order $order,
        public User $seller,
        public Collection $sellerItems,
    ) {}

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: "New Order Received ({$this->order->order_number}) | XpertBuilds",
        );
    }

    public function content(): Content
    {
        return new Content(
            view: 'emails.seller_order_notification',
        );
    }
}

