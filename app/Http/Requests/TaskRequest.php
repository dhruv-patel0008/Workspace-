<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class TaskRequest extends FormRequest
{
    public function authorize(): bool
    {
        // plug policies if you have them; allow for now
        return true;
    }

    public function attributes()
    {
        return [
            // Main task fields
            'title'                   => 'Task Title',
            'type_id'                 => 'Task Type',
            'due_date'                => 'Due Date',
            'estimated_hours'         => 'Estimated Hours',

            // Subtasks
            'subTasks'                        => 'Subtasks',
            'subTasks.*.title'                => 'Subtask Title',
            'subTasks.*.assignee_id'          => 'Subtask Assignee',
            'subTasks.*.due_date'             => 'Subtask Due Date',
            'subTasks.*.description'          => 'Subtask Description',
            'subTasks.*.target'               => 'Subtask Target',
            'subTasks.*.subtask_type_id'      => 'Subtask Type',
            'subTasks.*.estimated_hours'      => 'Subtask Estimated Hours',
            'subTasks.*.depends_on'           => 'Subtask Dependency',
        ];
    }


    public function rules(): array
    {
        return $this->isMethod('post')
            ? $this->storeRules()
            : $this->updateRules();
    }

    protected function storeRules(): array
    {
        return [
            'client_id'        => ['nullable', 'integer', 'exists:clients,id'],
            'title'            => ['required', 'string', 'max:255'],
            'description'      => ['nullable', 'string'],

            'type_id'          => ['required', 'integer', 'exists:task_types,id'],

            'status'    => ['required', 'string', Rule::in(array_keys(config('tasks.statuses')))],
            'priority'  => ['required', 'string', Rule::in(array_keys(config('tasks.priorities')))],

            'assignee_id'      => ['nullable', 'integer', 'exists:users,id'],
            'assigned_by_id'   => ['nullable', 'integer', 'exists:users,id'],

            'start_date'       => ['nullable', 'date'],
            'due_date'         => ['nullable', 'date'],
            'completed_at'     => ['nullable', 'date'],

            'estimated_hours'  => ['nullable', 'numeric', 'min:0'],
            'time_spent_hours' => ['nullable', 'numeric', 'min:0'],

            'approved_by'      => ['nullable', 'integer', 'exists:users,id'],
            'approved_at'      => ['nullable', 'date'],

            // recurrence
            'is_recurring'     => ['sometimes', 'boolean'],
            'rrule'            => ['nullable', 'string'],
            'recur_until'      => ['nullable', 'date'],

            // counter
            'current_count'    => ['nullable', 'integer', 'min:0'],
            'target_count'     => ['nullable', 'integer', 'min:1'],

            // QA
            'qa_review_by'     => ['nullable', 'integer', 'exists:users,id'],
            'qa_status' => ['nullable', 'string', Rule::in(array_keys(config('tasks.qa_statuses')))],
            'qa_reviewed_on'   => ['nullable', 'date'],

            // grouping / dependency
            'parent_task_id'     => ['nullable', 'integer', 'exists:tasks,id'],
            'depends_on_task_id' => ['nullable', 'integer', 'exists:tasks,id'],
            'blocker_text'       => ['nullable', 'string'],

            // tags as comma text
            'tags'               => ['nullable', 'string'],

            'send_client_email'  => ['sometimes', 'boolean'],

            'subTasks'                           => ['sometimes', 'array'],
            'subTasks.*.title'                   => ['required', 'string', 'max:255'],
            'subTasks.*.assignee_id'             => ['nullable', 'integer', 'exists:users,id'],
            'subTasks.*.due_date'                => ['nullable', 'date'],
            'subTasks.*.description'             => ['nullable', 'string'],
            'subTasks.*.target'                  => ['nullable', 'integer', 'min:1'],
            'subTasks.*.subtask_type_id'         => ['required', 'integer', 'exists:task_types,id'],
            'subTasks.*.estimated_hours'         => ['nullable', 'numeric', 'min:0'],
            'subTasks.*.depends_on'              => ['nullable'],
        ];
    }

    protected function updateRules(): array
    {
        return [
            'client_id'        => ['sometimes', 'nullable', 'integer', 'exists:clients,id'],
            'title'            => ['sometimes', 'string', 'max:255'],
            'description'      => ['sometimes', 'nullable', 'string'],

            'type_id'          => ['sometimes', 'integer', 'exists:task_types,id'],

            'status'    => ['required', 'string', Rule::in(array_keys(config('tasks.statuses')))],
            'priority'  => ['required', 'string', Rule::in(array_keys(config('tasks.priorities')))],

            'assignee_id'      => ['sometimes', 'nullable', 'integer', 'exists:users,id'],
            'assigned_by_id'   => ['nullable', 'integer', 'exists:users,id'],

            'start_date'       => ['sometimes', 'nullable', 'date'],
            'due_date'         => ['sometimes', 'nullable', 'date'],
            'completed_at'     => ['sometimes', 'nullable', 'date'],

            'estimated_hours'  => ['sometimes', 'nullable', 'numeric', 'min:0'],
            'time_spent_hours' => ['sometimes', 'nullable', 'numeric', 'min:0'],

            'approved_by'      => ['sometimes', 'nullable', 'integer', 'exists:users,id'],
            'approved_at'      => ['sometimes', 'nullable', 'date'],

            'is_recurring'     => ['sometimes', 'boolean'],
            'rrule'            => ['sometimes', 'nullable', 'string'],
            'recur_until'      => ['sometimes', 'nullable', 'date'],

            'current_count'    => ['sometimes', 'nullable', 'integer', 'min:0'],
            'target_count'     => ['sometimes', 'nullable', 'integer', 'min:1'],

            'qa_review_by'     => ['sometimes', 'nullable', 'integer', 'exists:users,id'],
            'qa_status' => ['nullable', 'string', Rule::in(array_keys(config('tasks.qa_statuses')))],
            'qa_reviewed_on'   => ['sometimes', 'nullable', 'date'],

            'parent_task_id'     => ['sometimes', 'nullable', 'integer', 'exists:tasks,id'],
            'depends_on_task_id' => ['sometimes', 'nullable', 'integer', 'exists:tasks,id'],
            'blocker_text'       => ['sometimes', 'nullable', 'string'],

            'tags'               => ['sometimes', 'nullable', 'string'],

            'send_client_email'  => ['sometimes', 'boolean'],
        ];
    }

    public function withValidator($validator)
    {
        $validator->after(function ($v) {
            // For update: ensure dependency != self
            $task = $this->route('task'); // works if you use route-model binding for {task}
            if ($task && $this->filled('depends_on_task_id')) {
                if ((int)$this->input('depends_on_task_id') === (int)$task->id) {
                    $v->errors()->add('depends_on_task_id', 'depends_on_task_id cannot equal the task id.');
                }
            }
        });
    }

    protected function prepareForValidation(): void
    {
        $merge = [];

        foreach (['is_recurring', 'send_client_email'] as $flag) {
            if ($this->has($flag)) {
                $merge[$flag] = filter_var($this->input($flag), FILTER_VALIDATE_BOOLEAN, FILTER_NULL_ON_FAILURE);
            }
        }

        if ($this->has('tags')) {
            $merge['tags'] = $this->normalizeTags($this->input('tags'));
        }

        if (!empty($merge)) {
            $this->merge($merge);
        }
    }

    private function normalizeTags(?string $tags): ?string
    {
        if ($tags === null) return null;
        $parts = array_map('trim', explode(',', $tags));
        $parts = array_values(array_unique(array_filter($parts, fn($t) => $t !== '')));
        return $parts ? implode(',', $parts) : null;
    }
}
