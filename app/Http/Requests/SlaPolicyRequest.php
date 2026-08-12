<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class SlaPolicyRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, \Illuminate\Contracts\Validation\ValidationRule|array|string>
     */
    public function rules(): array
    {
        $policyId = $this->route('slaPolicy') ? $this->route('slaPolicy')->id : null;

        return [
            'name' => [
                'required',
                'string',
                'max:255',
                'unique:sla_policies,name,' . $policyId . ',id,deleted_at,NULL',
            ],
            'working_minutes' => [
                'required',
                'integer',
                'min:1',
            ],
        ];
    }
}