<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class TaskTypeRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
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
            'name'               => ['required','string','max:100'],
            'department.id'      => ['nullable','integer','exists:departments,id'],
            'sla_policy.id'      => ['nullable','integer','exists:sla_policies,id'],
            'is_counter'         => ['sometimes','boolean'],
            'require_qa'         => ['sometimes','boolean'],
            'require_feedback'   => ['sometimes','boolean'],
            'skipped_hod_review'  => ['sometimes','boolean'],
            'default_estimate_hours' => ['nullable','numeric','min:0'],
        ];
    }

    protected function updateRules(): array
    {
        $id = optional($this->route('task_type'))->id
            ?? optional($this->route('taskType'))->id
            ?? $this->route('id');

        return [
            'name'               => ['sometimes','string','max:100'],
            'department.id'      => ['sometimes','nullable','integer','exists:departments,id'],
            'sla_policy.id'      => ['sometimes','nullable','integer','exists:sla_policies,id'],
            'is_counter'         => ['sometimes','boolean'],
            'require_qa'         => ['sometimes','boolean'],
            'require_feedback'   => ['sometimes','boolean'],
            'skipped_hod_review'  => ['sometimes','boolean'],
            'default_estimate_hours' => ['nullable','numeric','min:0'],
        ];
    }

    protected function prepareForValidation(): void
    {
        $merge = [];
        foreach (['is_counter','require_qa','require_feedback','skipped_hod_review'] as $flag) {
            if ($this->has($flag)) {
                $merge[$flag] = filter_var($this->input($flag), FILTER_VALIDATE_BOOLEAN, FILTER_NULL_ON_FAILURE);
            }
        }
        if ($merge) {
            $this->merge($merge);
        }
    }
}
