<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use App\Models\User;
use App\Models\Task;
use App\Models\Logs\TaskStatusLog;
use App\Models\KekaCronJobDetail;
use App\Models\KekaDailyAttendance;
use App\Services\KekaService;
use Carbon\Carbon;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class CheckUserActivity extends Command
{
    protected $signature = 'erp:check-activity';
    protected $description = 'Sync Keka attendance, check active tasks, and notify idle users.';

    protected $webhookUrl = '';
    protected $kekaService;

    protected $notifyUser = true;
    public function __construct(KekaService $kekaService)
    {
        parent::__construct();
        $this->kekaService = $kekaService;
        $this->webhookUrl = env('KEKA_WEBHOOK_URL');
    }

    public function handle()
    {
        $this->info('Starting Keka Activity Check...');

        $cronLog = KekaCronJobDetail::create([
            'run_at' => now(),
            'status' => 'running',
            'records_processed' => 0,
            'tasks_auto_stopped' => 0
        ]);

        try {
            $attendanceData = $this->kekaService->getDailyAttendanceForAll();

            $cronLog->update([
                'raw_response' => json_encode($attendanceData),
                'records_processed' => count($attendanceData)
            ]);

            $attendanceMap = collect($attendanceData)->keyBy('employeeNumber');

            // Targeted users
            // $users = User::whereIn('email', ['jeet@brainbean.in'])->get();
            $users = User::all();

            $totalStoppedTasks = 0;

            foreach ($users as $user) {
                $kekaRecordData = $attendanceMap->get($user->employee_id);

                if ($kekaRecordData) {
                    $dbRecord = $this->storeAttendanceData($user, $kekaRecordData);
                    $statusData = $this->analyzeKekaStatus($kekaRecordData);
                    $tasksStoppedForUser = $this->processUser($user, $statusData, $dbRecord);

                    $totalStoppedTasks += $tasksStoppedForUser;
                } else {
                    $this->info("No Keka record found for user: {$user->email}");
                }
            }

            $cronLog->update([
                'status' => 'success',
                'tasks_auto_stopped' => $totalStoppedTasks
            ]);

            $this->info("Activity check completed. Total tasks stopped: {$totalStoppedTasks}");

        } catch (\Exception $e) {
            $cronLog->update([
                'status' => 'failed',
                'error_message' => $e->getMessage() . "\n" . $e->getTraceAsString()
            ]);

            $this->error("Cron Job Failed: " . $e->getMessage());
            Log::error("Keka Cron Failed", ['exception' => $e]);
        }

        return Command::SUCCESS;
    }

    private function analyzeKekaStatus($record)
    {
        if (!$record || empty($record['firstInOfTheDay']['timestamp'])) {
            return ['is_logged_in' => false, 'last_out_time' => null];
        }

        $firstInRaw = $record['firstInOfTheDay']['timestamp'];
        $lastOutObj = $record['lastOutOfTheDay'] ?? null;

        if (!$lastOutObj || empty($lastOutObj['timestamp'])) {
            return [
                'is_logged_in' => true,
                'last_out_time' => null
            ];
        }

        $lastOutRaw  = $lastOutObj['timestamp'];
        $punchStatus = $lastOutObj['punchStatus'] ?? null;

        if ($firstInRaw === $lastOutRaw && $punchStatus === 0) {
            return [
                'is_logged_in' => true,
                'last_out_time' => null
            ];
        }

        $isLoggedOut = ($punchStatus === 1);

        return [
            'is_logged_in' => !$isLoggedOut,
            'last_out_time' => Carbon::parse($lastOutRaw)->setTimezone('Asia/Kolkata')
        ];
    }

    private function storeAttendanceData($user, $data)
    {
        try {
            $firstIn = isset($data['firstInOfTheDay']['timestamp'])
                ? Carbon::parse($data['firstInOfTheDay']['timestamp'])
                : null;

            $lastOut = isset($data['lastOutOfTheDay']['timestamp'])
                ? Carbon::parse($data['lastOutOfTheDay']['timestamp'])
                : null;

            return KekaDailyAttendance::updateOrCreate(
                [
                    'user_id' => $user->id,
                    'attendance_date' => Carbon::parse($data['attendanceDate'])->format('Y-m-d'),
                ],
                [
                    'keka_employee_number' => $data['employeeNumber'],
                    'keka_attendance_id' => $data['id'],
                    'shift_start_time' => isset($data['shiftStartTime']) ? Carbon::parse($data['shiftStartTime']) : null,
                    'shift_end_time'   => isset($data['shiftEndTime']) ? Carbon::parse($data['shiftEndTime']) : null,
                    'shift_duration'   => $data['shiftDuration'] ?? 0,
                    'gross_hours'      => $data['totalGrossHours'] ?? 0,
                    'effective_hours'  => $data['totalEffectiveHours'] ?? 0,
                    'break_duration'   => $data['totalBreakDuration'] ?? 0,
                    'overtime_effective_duration' => $data['totalEffectiveOvertimeDuration'] ?? 0,
                    'overtime_gross_duration'     => $data['totalGrossOvertimeDuration'] ?? 0,
                    'first_in_time' => $firstIn,
                    'last_out_time' => $lastOut,
                ]
            );
        } catch (\Exception $e) {
            Log::error("Failed to store attendance for {$user->email}", ['error' => $e->getMessage()]);
            return null;
        }
    }

    private function processUser($user, $statusData, $dbRecord)
    {
        $isLoggedIn = $statusData['is_logged_in'];
        $lastOutTime = $statusData['last_out_time'] ?? ($dbRecord->last_out_time ?? null);

        if ($isLoggedIn) {
            $this->info("✅ User: {$user->email} is ONLINE");
            $this->handleOnlineUser($user, $dbRecord);
            return 0;
        } else {
            $this->info("❌ User: {$user->email} is OFFLINE");
            return $this->handleOfflineUser($user, $lastOutTime);
        }
    }

    private function handleOfflineUser($user, $lastOutTime)
    {
        $activeTasks = \App\Models\Task::where('assignee_id', $user->id)
            ->where('status', 'in_progress')
            ->get();

        if ($activeTasks->isEmpty()) {
            return 0;
        }

        if ($lastOutTime) {
            $stopTime = \Carbon\Carbon::parse($lastOutTime)->timezone('UTC');
        } else {
            $stopTime = now('UTC');
        }

        $count = 0;

        foreach ($activeTasks as $task) {
            $oldStatus = $task->status;

            $task->status = 'assigned';
            $task->saveQuietly();

            $log = new TaskStatusLog([
                'task_id'        => $task->id,
                'old_status'     => $oldStatus,
                'new_status'     => 'assigned',
                'changed_by'     => null,
                'trigger_source' => 'keka_cron',
            ]);

            $log->timestamps = false;
            $log->created_at = $stopTime;
            $log->updated_at = $stopTime;
            $log->save();

            $count++;
        }

        return $count;
    }
    private function handleOnlineUser($user, $dbRecord)
    {
        $hasInProgressTask = \App\Models\Task::where('assignee_id', $user->id)
            ->where('status', 'in_progress')
            ->exists();

        if (!$hasInProgressTask) {
            if ($dbRecord && $dbRecord->idle_alert_sent) {
                // Alert already sent
            } else {
                $currentMinute = now('Asia/Kolkata')->minute;
                $isTargetMinute = in_array($currentMinute, range(30, 35)) || in_array($currentMinute, range(45, 50));

                if ($isTargetMinute) {
                    $skipEmails = ['jay@brainbean.in'];
                    if (!in_array($user->email, $skipEmails)) {
                        $this->sendWebhook(
                            $user->email,
                            "ALERT-IDLE",
                            "⚠️ Action Required: You are clocked in but have no task in progress. Please start a task immediately."
                        );
                    }

                    if ($user->is_department_head || $user->is_team_lead) {
                        $pendingReviews = \App\Models\Task::reviewCount($user)->count();

                        if ($pendingReviews > 0) {
                            $this->sendWebhook(
                                $user->email,
                                "REVIEW-REQ",
                                "📝 You have {$pendingReviews} tasks waiting for your review."
                            );
                        }
                    }

                    if ($dbRecord) {
                        $dbRecord->idle_alert_sent = 1;
                        $dbRecord->save();
                    }
                }
            }
        } else {
            if ($dbRecord && $dbRecord->idle_alert_sent) {
                $dbRecord->idle_alert_sent = 0;
                $dbRecord->save();
            }
        }
    }

    private function sendWebhook($email, $ticketId, $message)
    {
        if($this->notifyUser) {
            $payload = [
                "ticket_id"      => $ticketId,
                "msg_to_be_sent" => $message,
                "user_email"     => $email
            ];

            try {
                Http::timeout(5)->post($this->webhookUrl, $payload);
            } catch (\Exception $e) {
                Log::warning("Webhook Exception for {$email}: " . $e->getMessage());
            }

        }
    }
}