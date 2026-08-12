<?php

namespace App\Console\Commands;

use App\Mail\DesignFilesMail;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;

class SendDesignFiles extends Command
{
    protected $signature = 'design:send {recipient? : The email address to send the design to.} {--dept=website : Department (website, graphics, seo, erp, marketing-sales).} {--cc=* : Additional CC recipients.} {--url= : Survey URL for the "Take Quick Survey" button.}';
    protected $description = 'Emails the department Feedback Survey design as the message body.';

    protected $defaultRecipient = 'jay@brainbean.in';

    public function handle()
    {
        $recipientEmail = $this->argument('recipient') ?? $this->defaultRecipient;
        $ccEmails = $this->option('cc');
        $surveyUrl = $this->option('url');
        $department = $this->option('dept');

        if (!array_key_exists($department, DesignFilesMail::DEPARTMENTS)) {
            $this->error('Invalid --dept. Choose one of: ' . implode(', ', array_keys(DesignFilesMail::DEPARTMENTS)));
            return Command::FAILURE;
        }

        try {
            $mail = Mail::to($recipientEmail);

            if (!empty($ccEmails)) {
                $mail->cc($ccEmails);
            }

            $mail->send(new DesignFilesMail($department, $surveyUrl));

            $this->info("{$department} design sent to {$recipientEmail}.");
        } catch (\Throwable $e) {
            $this->error("Failed: {$e->getMessage()}");
            Log::error('Design Email Failure: ' . $e->getMessage());
            return Command::FAILURE;
        }

        return Command::SUCCESS;
    }
}
