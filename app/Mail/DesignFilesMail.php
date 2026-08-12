<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Address;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class DesignFilesMail extends Mailable
{
    use Queueable, SerializesModels;

    public ?string $surveyUrl;
    public string $department;

    public const DEPARTMENTS = [
        'website' => [
            'view' => 'emails.design_files_website',
            'subject' => 'Are we Meeting your Expectations? - Website Feedback',
        ],
        'graphics' => [
            'view' => 'emails.design_files_graphics',
            'subject' => 'Are we Meeting your Expectations? - Graphics Feedback',
        ],
        'seo' => [
            'view' => 'emails.design_files_seo',
            'subject' => 'Are we Meeting your Expectations? - SEO Feedback',
        ],
        'erp' => [
            'view' => 'emails.design_files_erp',
            'subject' => 'Are we Meeting your Expectations? - ERP Feedback',
        ],
        'marketing-sales' => [
            'view' => 'emails.design_files_marketing_sales',
            'subject' => 'Are we Meeting your Expectations? - Marketing & Sales Feedback',
        ],
    ];

    public function __construct(string $department = 'website', ?string $surveyUrl = null)
    {
        if (!array_key_exists($department, self::DEPARTMENTS)) {
            throw new \InvalidArgumentException("Unknown department: {$department}");
        }

        $this->department = $department;
        $this->surveyUrl = $surveyUrl;
    }

    public function envelope(): Envelope
    {
        return new Envelope(
            from: new Address(config('mail.from.address'), 'Brainbean Technolabs'),
            subject: self::DEPARTMENTS[$this->department]['subject'],
        );
    }

    public function content(): Content
    {
        return new Content(
            view: self::DEPARTMENTS[$this->department]['view'],
            with: [
                'surveyUrl' => $this->surveyUrl,
            ],
        );
    }
}
