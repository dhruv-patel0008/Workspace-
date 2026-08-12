<?php

namespace App\Console\Commands;

use App\Mail\DailyChecklistReportMail;
use App\Exports\DailyChecklistReportExport;
use App\Exports\EmployeeUtilizationExport;
use App\Exports\ClientProjectReportExport;
use App\Services\TaskReportService;
use App\Services\UserReportService;
use App\Services\ClientDetailedReportService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Carbon\Carbon;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Mail;
use Maatwebsite\Excel\Facades\Excel;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;

class SendDailyChecklistReport extends Command
{
    protected $signature = 'report:daily-checklist {recipient? : The email address to send the report to.}';
    protected $description = 'Sends the daily checklist, employee utilization, and client reports via email.';

    protected $defaultRecipient = 'info@brainbean.in';

    protected $defaultCc = [
        'jay@brainbean.in',
        'jeet@brainbean.in'
    ];

    public function handle()
    {
        $recipientEmail = $this->argument('recipient') ?? $this->defaultRecipient;
        $today = Carbon::today();
        $dateFrom = null;
        $dateTo = null;

        if ($today->isMonday()) {
            $dateFrom = $today->copy()->subDays(2)->startOfDay();
            $dateTo = $today->copy()->subDay()->endOfDay();
        } else if ($today->isWeekday() || $today->isSaturday()) {
            $dateFrom = $today->copy()->subDay()->startOfDay();
            $dateTo = $today->copy()->subDay()->endOfDay();
        } else {
            return Command::SUCCESS;
        }
        // dd($dateFrom->toDateString(), $dateTo->toDateString());
        $request = new Request();
        $request->merge([
            'created_at' => json_encode([
                'from' => $dateFrom->toDateString(),
                'to' => $dateTo->toDateString()
            ]),
            'per_page' => 2000,
            'show_empty' => true,
        ]);

        if (!Auth::check()) {
            Auth::loginUsingId(240);
        }

        $filesToAttach = [];

        try {
            $checklistData = app(TaskReportService::class)->getChecklistData($request);
            $tasks = collect($checklistData->items());

            $utilizationData = app(UserReportService::class)->getUtilizationData($request);

            $clientData = app(ClientDetailedReportService::class)->getReportData($request);

            $tempDir = 'temp';
            if (!Storage::disk('local')->exists($tempDir)) {
                Storage::disk('local')->makeDirectory($tempDir);
            }

            $dateStr = Carbon::now()->format('Ymd_His');

            $checklistPath = "{$tempDir}/Checklist_{$dateStr}.xlsx";
            Excel::store(new DailyChecklistReportExport($tasks), $checklistPath, 'local');
            $filesToAttach[] = ['path' => Storage::disk('local')->path($checklistPath), 'name' => "Daily_Checklist_{$dateStr}.xlsx"];

            $utilPath = "{$tempDir}/Utilization_{$dateStr}.xlsx";
            Excel::store(new EmployeeUtilizationExport($utilizationData['data']), $utilPath, 'local');
            $filesToAttach[] = ['path' => Storage::disk('local')->path($utilPath), 'name' => "Employee_Utilization_{$dateStr}.xlsx"];

            $clientPath = "{$tempDir}/Client_Report_{$dateStr}.xlsx";
            Excel::store(new ClientProjectReportExport($clientData), $clientPath, 'local');

            $filesToAttach[] = ['path' => Storage::disk('local')->path($clientPath), 'name' => "Client_Project_Report_{$dateStr}.xlsx"];

            $mail = Mail::to($recipientEmail);

            if (!empty($this->defaultCc)) {
                $mail->cc($this->defaultCc);
            }

            $mail->send(new DailyChecklistReportMail($filesToAttach, $dateFrom, $dateTo));

            $this->info("All reports sent to $recipientEmail.");
            print_r('Files sent: ' . implode(', ', array_column($filesToAttach, 'name')));
        } catch (\Throwable $e) {
            $this->error("Failed: {$e->getMessage()}");
            Log::error("Combined Report Failure: " . $e->getMessage());
            print_r('Files attempted: ' . implode(', ', array_column($filesToAttach, 'name')));
            return Command::FAILURE;
        } finally {
            foreach ($filesToAttach as $file) {
                if (file_exists($file['path'])) {
                    unlink($file['path']);
                }
            }
        }

        return Command::SUCCESS;
    }
}
