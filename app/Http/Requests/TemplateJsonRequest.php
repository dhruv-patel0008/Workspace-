<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class TemplateJsonRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'name'            => 'required|string|max:255',
            'is_recurring'    => 'required|boolean',

            /* --- template_data --- */
            'template_data.title'       => 'required|string|max:255',
            'template_data.description' => 'nullable|string',
            'template_data.client_id'   => 'nullable|integer|exists:clients,id',
            'template_data.assignee_id' => 'nullable|integer|exists:users,id',
            'template_data.type_id'     => 'nullable|integer|exists:task_types,id',
            'template_data.priority'    => 'nullable|in:P0,P1,P2,P3,P4',
            'template_data.estimated_hours' => 'nullable|numeric|min:1',
            'template_data.tags'        => 'nullable|string', // comma list
            'template_data.send_client_email' => 'nullable|boolean',
            'template_data.sub_tasks' => 'nullable|string', // JSON string

            /* --- recurring_data (only when is_recurring == true) --- */
            'recurring_data.rrule'        => 'required_if:is_recurring,true|string',
            // 'recurring_data.recur_until'  => 'required_if:is_recurring,true|date',
            // 'recurring_data.target_count' => 'nullable|integer|min:1',
        ];
    }

    protected function prepareForValidation(): void
    {
        // make sure booleans come in as true/false even when missing
        $this->merge([
            'is_recurring' => $this->boolean('is_recurring'),
            'template_data.send_client_email' => $this->boolean('template_data.send_client_email'),
        ]);
    }
}