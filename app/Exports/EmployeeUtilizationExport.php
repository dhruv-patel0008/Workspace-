<?php

namespace App\Exports;

use Maatwebsite\Excel\Concerns\FromCollection;
use Maatwebsite\Excel\Concerns\WithHeadings;
use Maatwebsite\Excel\Concerns\WithMapping;
use Maatwebsite\Excel\Concerns\ShouldAutoSize;

class EmployeeUtilizationExport implements FromCollection, WithHeadings, WithMapping, ShouldAutoSize
{
    protected $data;

    public function __construct($data)
    {
        $this->data = $data;
    }

    public function collection()
    {
        $rows = collect();
        foreach ($this->data as $dept) {
            // Add Department Header Row
            $rows->push([
                'name' => $dept['department_name'],
                'is_header' => true
            ]);

            foreach ($dept['users'] as $user) {
                // dd($this->data, $dept, $user);
                $user['is_header'] = false;
                $rows->push($user);
            }
        }
        return $rows;
    }

    public function headings(): array
    {
        return ['User Name', 'Department', 'Total Task', 'Shift Hours', 'Total Working Hrs', 'Idle Hours', 'Est. Working Hrs'];
    }

    public function map($row): array
    {
        if ($row['is_header']) {
            return [$row['name'], '', '', '', '', '', ''];
        }

        return [
            $row['name'],
            $row['department_name'],
            (string)$row['task_count'],
            $this->formatMinutes($row['shift_minutes']),
            $this->formatMinutes($row['worked_minutes']),
            $this->formatMinutes($row['idle_minutes']),
            $this->formatMinutes($row['estimated_minutes']),
        ];
    }

    private function formatMinutes($mins)
    {
        $hours = floor($mins / 60);
        $m = $mins % 60;
        return "{$hours}h {$m}m";
    }
}