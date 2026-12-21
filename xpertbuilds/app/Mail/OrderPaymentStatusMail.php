<?php

namespace App\Mail;

use App\Models\Order;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class OrderPaymentStatusMail extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(
        public Order $order,
        public string $trackUrl,
    ) {}

    public function envelope(): Envelope
    {
        $status = ucfirst($this->order->status);
        $payment = ucfirst($this->order->payment_status);

        return new Envelope(
            subject: "Order {$this->order->order_number} Update: {$status} / Payment {$payment}",
        );
    }

    public function content(): Content
    {
        return new Content(
            view: 'emails.order_payment_status',
        );
    }
}

