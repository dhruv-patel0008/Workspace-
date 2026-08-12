<?php

namespace App\Console\Commands;

use App\Mail\DesignFilesMail;
use App\Models\FeedbackEmailLog;
use App\Models\Task;
use Illuminate\Console\Command;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;

class SendCompletedTaskFeedbackEmails extends Command
{
    protected $signature = 'feedback:send-completed-task-emails
        {--period=previous : Which month to process - "previous" (last calendar month) or "current" (this calendar month).}
        {--dry-run : List what would be sent without actually sending any email.}';

    protected $description = 'For each client with a completed task in one of the 5 feedback departments during the target month, send one feedback survey email.';

    public function handle(): int
    {
        $period = $this->option('period');

        if (!in_array($period, ['previous', 'current'], true)) {
            $this->error('Invalid --period. Use "previous" or "current".');
            return Command::FAILURE;
        }

        $isDryRun = (bool) $this->option('dry-run');

        $target = $period === 'current'
            ? Carbon::now()
            : Carbon::now()->subMonthNoOverflow();

        $monthStart = $target->copy()->startOfMonth();
        $monthEnd = $target->copy()->endOfMonth();
        $periodKey = $target->format('Y-m');

        $departmentMap = config('feedback_departments', []);
        $departmentNames = array_values($departmentMap);

        $this->info("Processing completed tasks for {$periodKey} ({$monthStart->toDateString()} to {$monthEnd->toDateString()}).");

        $tasks = Task::where('status', 'completed')
            ->whereBetween('completed_at', [$monthStart, $monthEnd])
            ->whereNotNull('client_id')
            ->whereHas('type.department', function ($query) use ($departmentNames) {
                $query->whereIn('name', $departmentNames);
            })
            ->with(['client', 'type.department'])
            ->orderBy('completed_at')
            ->get();

        if ($tasks->isEmpty()) {
            $this->info('No completed tasks found for this period.');
            return Command::SUCCESS;
        }

        $sent = 0;
        $alreadySent = 0;
        $skippedNoEmail = 0;

        // Group by client + department
        $groups = $tasks->groupBy(function ($task) {
            return $task->client_id . '_' . $task->type->department->name;
        });

        foreach ($groups as $groupTasks) {

            $latestTask = $groupTasks->sortByDesc('completed_at')->first();
            $client = $latestTask->client;

            // TESTING ONLY
            if ($client->id != 1) {
                continue;
            }

            if (!$client || empty($client->email)) {
                $skippedNoEmail++;
                continue;
            }

            $departmentName = $latestTask->type?->department?->name;
            $departmentKey = array_search($departmentName, $departmentMap, true);

            if ($departmentKey === false) {
                continue;
            }

            // Check whether this client has already received this department's email this month
            if (
                FeedbackEmailLog::where('client_id', $client->id)
                    ->where('period', $periodKey)
                    ->where('department_key', $departmentKey)
                    ->exists()
            ) {
                $alreadySent++;
                continue;
            }

            if ($isDryRun) {
                $this->line(
                    "[dry-run] Would email {$client->email} ({$client->name}) " .
                    "for department '{$departmentKey}' using task #{$latestTask->id}"
                );
                continue;
            }

            try {
                // Production
                // Mail::to($client->email)->send(new DesignFilesMail($departmentKey));

                // Testing
                Mail::to('jeet@brainbean.in')->send(new DesignFilesMail($departmentKey));

                FeedbackEmailLog::create([
                    'client_id'      => $client->id,
                    'period'         => $periodKey,
                    'department_key' => $departmentKey,
                    'task_id'        => $latestTask->id,
                    'email'          => $client->email,
                    'sent_at'        => now(),
                ]);

                $sent++;

                $this->info("Sent {$departmentKey} feedback email to {$client->name}");
            } catch (\Throwable $e) {
                $this->error("Failed to email {$client->email}: {$e->getMessage()}");

                Log::error('Feedback survey email failure', [
                    'client_id' => $client->id,
                    'department_key' => $departmentKey,
                    'error' => $e->getMessage(),
                ]);
            }
        }

        $this->info("Sent: {$sent}");
        $this->info("Already sent: {$alreadySent}");
        $this->info("Skipped (no email): {$skippedNoEmail}");

        return Command::SUCCESS;
    }
}
