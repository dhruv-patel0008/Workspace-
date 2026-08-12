<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Attachment;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;
use Carbon\Carbon;

class DailyChecklistReportMail extends Mailable
{
    use Queueable, SerializesModels;

    public $filesToAttach;
    public Carbon $reportDateFrom;
    public Carbon $reportDateTo;

    public function __construct(array $filesToAttach, Carbon $dateFrom, Carbon $dateTo)
    {
        $this->filesToAttach = $filesToAttach;
        $this->reportDateFrom = $dateFrom;
        $this->reportDateTo = $dateTo;
    }

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: 'Daily Checklist & Utilization Report',
        );
    }

    public function content(): Content
    {
        return new Content(
            view: 'emails.daily_checklist_report',
            with: [
                'reportDateFrom' => $this->reportDateFrom->format('d M Y'),
                'reportDateTo' => $this->reportDateTo->format('d M Y'),
            ],
        );
    }

    public function attachments(): array
    {
        $attachments = [];

        foreach ($this->filesToAttach as $file) {
            if (file_exists($file['path'])) {
                $attachments[] = Attachment::fromPath($file['path'])
                    ->as($file['name'])
                    ->withMime('application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
            }
        }

        return $attachments;
    }
}
