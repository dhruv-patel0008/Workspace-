<?php

namespace App\Mail;

// 1. Change the import to match your actual model
use App\Models\MeetingMinute;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class MinuteShared extends Mailable
{
    use Queueable, SerializesModels;

    public $emailSubject;
    public $bodyHtml;
    public $minute;
    public $recipientName;

    /**
     * Create a new message instance.
     */
    // 2. Update the type hint in the constructor here:
    public function __construct($subject, $body, MeetingMinute $minute, $name = null)
    {
        $this->emailSubject = $subject;
        $this->bodyHtml = $body;
        $this->minute = $minute;
        $this->recipientName = $name;
    }

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: $this->emailSubject,
        );
    }

    public function content(): Content
    {
        return new Content(
            view: 'emails.minutes.shared',
            with: [
                'body' => $this->bodyHtml,
                'minute' => $this->minute,
                'name' => $this->recipientName,
            ],
        );
    }
}