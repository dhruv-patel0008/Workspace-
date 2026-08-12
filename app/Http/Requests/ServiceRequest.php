<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class ServiceRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return $this->isMethod('post') && !$this->route('service')
            ? $this->storeRules()
            : $this->updateRules();
    }

    protected function storeRules(): array
    {
        return [
            'name'            => ['required', 'string', 'max:150', 'unique:services,name'],
            'description'     => ['nullable', 'string'],
            'task_type_ids'   => ['nullable', 'array'],
            'task_type_ids.*' => ['integer', 'exists:task_types,id'],
        ];
    }

    protected function updateRules(): array
    {
        $service = $this->route('service');
        $id = $service?->id ?? $service;

        return [
            'name'            => ['required', 'string', 'max:150', Rule::unique('services', 'name')->ignore($id)->whereNull('deleted_at')],
            'description'     => ['nullable', 'string'],
            'task_type_ids'   => ['nullable', 'array'],
            'task_type_ids.*' => ['integer', 'exists:task_types,id'],
        ];
    }

    public function attributes(): array
    {
        return [
            'name'            => 'Service Name',
            'task_type_ids.*' => 'Task Type',
        ];
    }
}
