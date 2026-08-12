<?php

namespace App\Http\Controllers;

use App\Http\Requests\TemplateJsonRequest;
use App\Models\Client;
use App\Models\Task;
use App\Models\TaskType;
use App\Models\Template;
use App\Models\TemplateCronLog;
use App\Models\User;
use Illuminate\Support\Facades\Auth;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class TemplateToTaskController extends Controller
{
    /**
     * Helper method to determine if a template is due for task creation today based on its recurrence rule.
     */
    private function isTemplateDueToday(Template $template, Carbon $today): bool
    {
        $recurringData = $template->recurring_data;
        if (!$recurringData || !isset($recurringData['rrule'])) {
            return false;
        }

        $rrule = $recurringData['rrule'];
        $lastTaskDate = $template->last_task_created_at ? $template->last_task_created_at->startOfDay() : null;

        // --- RRule Parsing (robust replacement for Arr::pluck) ---
        $rruleComponents = explode(';', $rrule);
        $params = [];
        foreach ($rruleComponents as $component) {
            if (strpos($component, '=') !== false) {
                list($key, $value) = explode('=', $component, 2);
                $params[$key] = $value;
            }
        }

        $freq = $params['FREQ'] ?? null;
        $interval = (int)($params['INTERVAL'] ?? 1);

        // --- UNTIL DATE CHECK ---
        $untilDateString = null;
        if (isset($recurringData['recur_until']) && $recurringData['recur_until']) {
            // Priority 1: Use the separate 'recur_until' field (assumed Y-m-d format)
            $untilDateString = $recurringData['recur_until'];
        } elseif (isset($params['UNTIL'])) {
            // Priority 2: Fallback to RRule UNTIL field (YYYYMMDDTHHMMSSZ format)
            $untilDateString = substr($params['UNTIL'], 0, 8); // Extract YYYYMMDD
        }

        // Check 1: Has the UNTIL date passed?
        $untilPassed = $untilDateString && Carbon::parse($untilDateString)->lt($today);
        if ($untilPassed) {
            return false;
        }

        // Check 2: Determine if today is the day based on interval and last creation date
        $isDueByInterval = false;

        if ($lastTaskDate) {
            switch ($freq) {
                case 'DAILY':
                    $isDueByInterval = $lastTaskDate->diffInDays($today) >= $interval;
                    break;
                case 'WEEKLY':
                    $isDueByInterval = $lastTaskDate->diffInWeeks($today) >= $interval;
                    break;
                case 'MONTHLY':
                    $isDueByInterval = $lastTaskDate->diffInMonths($today) >= $interval;
                    break;
                case 'YEARLY':
                    $isDueByInterval = $lastTaskDate->diffInYears($today) >= $interval;
                    break;
            }
        } else {
            // First occurrence: it's due today, subject to any day/date constraints
            $isDueByInterval = true;
        }

        if (!$isDueByInterval) {
            return false;
        }

        // Check 3: Apply day/date constraints (BYDAY, BYMONTHDAY)
        switch ($freq) {
            case 'DAILY':
                return true;

            case 'WEEKLY':
                if (isset($params['BYDAY'])) {
                    $byDays = explode(',', $params['BYDAY']);
                    $todayAbbr = strtoupper(substr($today->format('D'), 0, 2)); // MO, TU, WE, etc.
                    return in_array($todayAbbr, $byDays);
                }
                return true;

            case 'MONTHLY':
                if (isset($params['BYMONTHDAY'])) {
                    return (int)$params['BYMONTHDAY'] === $today->day;
                } else {
                    // Logic for monthly recurrence without a specific day number
                    $startDay = $lastTaskDate ? $lastTaskDate->day : 1;
                    if ($interval === 1) {
                         return $today->day === $startDay;
                    }
                    return $lastTaskDate ? $today->day === $lastTaskDate->day : $today->day === 1;
                }

            case 'YEARLY':
                $targetMonth = $lastTaskDate ? $lastTaskDate->month : 1;
                $targetDay = $lastTaskDate ? $lastTaskDate->day : 1;

                if (isset($params['BYMONTHDAY'])) {
                    $targetDay = (int)$params['BYMONTHDAY'];
                }

                return $today->day === $targetDay && $today->month === $targetMonth;

            default:
                return false;
        }
    }


    /**
     * Cronjob function to find recurring templates that need a task created today.
     */
    public function createTaskCronjob()
    {
        $templates = Template::where('is_recurring', true)->get();
        $templatesLogData = [];
        $relatedTaskIds = [];
        $today = Carbon::today();
        $logSummary = ['processed' => 0, 'created' => 0, 'errors' => 0];

        try {
            DB::beginTransaction();

            // 1. Create Initial Log Entry (get a unique string ID)
            $cronJobId = (int)(time() . rand(1000, 9999));
            $cronLog = TemplateCronLog::create([
                'cronjob_id' => $cronJobId,
                'templates_log_data' => [],
                'related_task_ids' => [],
            ]);

            // 2. Loop through all recurring templates
            foreach ($templates as $template) {
                $logSummary['processed']++;
                $templateLog = [
                    'template_id' => $template->id,
                    'template_name' => $template->name,
                    'status' => 'skipped',
                    'last_cronjob_id' => $template->last_cronjob_id ?? null,
                    'task_id' => null,
                    'error' => null,
                ];

                $lastTaskDate = $template->last_task_created_at ? $template->last_task_created_at->startOfDay() : null;

                // Check 1: Already created today?
                if ($lastTaskDate && $lastTaskDate->gte($today)) {
                    $templateLog['reason'] = 'Task already created today';
                    $templatesLogData[] = $templateLog;
                    continue;
                }

                // Use the reusable due check
                if ($this->isTemplateDueToday($template, $today)) {
                    $data = $template->getTaskCreationData();
                    $creationResult = $this->createTaskFromTemplateData(
                        $data['template_data'] ?? [],
                        $data['template_id'],
                        $data['template_name'],
                        $data['created_by']
                    );
                    if (isset($creationResult['task_id'])) {
                        // Success: Update template and log data
                        $taskId = $creationResult['task_id'];
                        $all_task_ids = $creationResult['all_task_ids'];
                        $sub_task_ids = $creationResult['sub_task_ids'];
                        $template->last_task_created_at = Carbon::now();
                        $template->last_cronjob_id = $cronJobId; // Store the string ID
                        $template->save();

                        $relatedTaskIds = $all_task_ids;
                        $templateLog['status'] = 'success';
                        $templateLog['task_id'] = $taskId;
                        $templateLog['sub_task_id'] = $sub_task_ids;
                        $templateLog['all_task_ids'] = $all_task_ids;
                        $logSummary['created']++;
                    } else {
                        // Error: Log the failure
                        $templateLog['status'] = 'error';
                        $templateLog['error'] = $creationResult['error'];
                        $logSummary['errors']++;
                    }
                }
                $templatesLogData[] = $templateLog;
            }

            // 3. Finalize the Log Entry
            $cronLog->templates_log_data = $templatesLogData;
            $cronLog->related_task_ids = $relatedTaskIds;
            $cronLog->save();

            DB::commit();

            return new JsonResponse(['status' => 'success', 'summary' => $logSummary, 'log_id' => $cronJobId]);

        } catch (\Exception $e) {
            DB::rollBack();
            Log::error("Fatal error during template cronjob: " . $e->getMessage());

            return new JsonResponse([
                'status' => 'fatal_error',
                'message' => 'Critical error during cron execution. Check logs for details.',
                'exception' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Example: Public endpoint to create a task manually from a template (reusing logic).
     */
    public function createTaskManually($id)
    {
        $template = Template::findOrFail($id);
        if(!$template) {
            return response()->json([
                'status' => 'error',
                'message' => 'Template not found.',
            ], 404);
        }
        $data = $template->getTaskCreationData();

        $creationResult = $this->createTaskFromTemplateData(
            $data['template_data'],
            $data['template_id'],
            $data['template_name'],
            Auth::id() // Use the current user as the explicit creator for manual task
        );

        if (isset($creationResult['task_id'])) {
            return redirect()->route('templates.index')->with('success', 'New task created successfully from template.');
        } else {
            return redirect()->route('templates.index')->with('error', 'Task creation failed: ' . $creationResult['error']);
        }
    }


    /**
     * CORE REUSABLE LOGIC: Creates a new Task instance from raw template data.
     * This function is used by both the cron job and manual creation methods.
     *
     * @param array $templateData The array data used to populate the task fields.
     * @param int $templateId ID of the originating template.
     * @param string $templateName Name of the originating template.
     * @param int $createdBy ID of the user who created the template/task.
     * @return array Returns ['task_id' => id] on success, or ['error' => message] on failure.
     */
     private function createTaskFromTemplateData(
        array $templateData,
        int $templateId,
        string $templateName,
        int $createdBy
    ): array {
        if (!isset($templateData['client_id']) || !isset($templateData['type_id']) || !isset($templateData['assignee_id'])) {
             return ['error' => 'Missing critical fields (client_id, type_id, or assignee_id) in template data.'];
        }

        $dueDateOffsetDays = $templateData['due_days'] ?? 0;
        $dueDate = Carbon::today()->addDays($dueDateOffsetDays)->toDateString();

        // Determine who assigned the task
        $assignedById = $templateData['assigned_by']['id'] ?? $createdBy;
        $task_status = 'assigned';
        try {
            DB::beginTransaction();
            // 1. Prepare Parent Task Fields
            $parentTaskFields = [
                'title'          => $templateData['title'] ?? 'Task from Template ID ' . $templateId,
                'client_id'      => $templateData['client_id'],
                'type_id'        => $templateData['type_id'],
                'assignee_id'    => $templateData['assignee_id'],
                'assigned_by_id' => $assignedById,
                'due_date'       => $dueDate,
                'estimated_hours'=> $templateData['estimated_hours'] ?? null,
                'priority'       => $templateData['priority'] ?? 'medium',
                'description'    => $templateData['description'] ?? $templateName,
                'tags'           => $templateData['tags'] ?? null,
                'created_by'     => $createdBy,
                'status'         => $task_status,
            ];

            // 2. Create Parent Task
            $parentTask = Task::create($parentTaskFields);
            $parentTaskId = $parentTask->id;
            $sub_task_ids = [];
            // 3. Create Subtasks if they exist
            if (isset($templateData['subtasks']) && is_array($templateData['subtasks'])) {
                foreach ($templateData['subtasks'] as $subtaskData) {
                    $subtaskDueDateOffset = $subtaskData['due_days'] ?? 0;
                    $subtaskDueDate = Carbon::today()->addDays($subtaskDueDateOffset)->toDateString();
                    $subtaskFields = [
                        'parent_task_id'    => $parentTaskId,
                        'title'             => $subtaskData['title'] ?? 'Subtask',
                        'assignee_id'       => !empty($subtaskData['assignee_id']) ? $subtaskData['assignee_id'] : $parentTask->assignee_id,
                        'type_id'           => !empty($subtaskData['subtask_type_id']) ? $subtaskData['subtask_type_id'] : $parentTask->type_id,
                        'assigned_by_id'    => $assignedById,
                        'client_id'         => $parentTask->client_id,
                        'due_date'          => $subtaskDueDate,
                        'priority'          => $parentTask->priority,
                        'description'       => $subtaskData['description'] ?? null,
                        'estimated_hours'   => $subtaskData['estimated_hours'] ?? null,
                        'created_by'        => $createdBy,
                        'status'            => $task_status,
                    ];

                    $sub_task_created = Task::create($subtaskFields);
                    $sub_task_ids[] = $sub_task_created->id;
                }
            }
            $con_summery_ids = array_merge([$parentTaskId], $sub_task_ids);
            DB::commit();
            return ['task_id' => $parentTaskId, 'sub_task_ids' => $sub_task_ids, 'all_task_ids' => $con_summery_ids];

        } catch (\Exception $e) {
            DB::rollBack();
            Log::error("Failed to create task(s) from template ID {$templateId}: " . $e->getMessage());
            // Rollback is usually handled by a database transaction if needed, but for simplicity here, we log and fail.
            return ['error' => 'Task creation failed due to database or model constraint error.'];
        }
    }
}