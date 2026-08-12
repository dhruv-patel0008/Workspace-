<?php

namespace App\Exports;

use Maatwebsite\Excel\Concerns\FromCollection;
use Maatwebsite\Excel\Concerns\WithHeadings;
use Maatwebsite\Excel\Concerns\ShouldAutoSize;

class ClientProjectReportExport implements FromCollection, WithHeadings, ShouldAutoSize
{
    protected $categories;
    protected $clientRows;

    public function __construct($data)
    {
        $rawData = $data['data'] ?? [];
        $tempClientData = [];
        $allDepartments = collect();

        foreach ($rawData as $client) {
            if (($client['type'] ?? '') === 'client') {
                $clientName = $client['name'];

                if (!isset($tempClientData[$clientName])) {
                    $tempClientData[$clientName] = [];
                }

                foreach ($client['children'] ?? [] as $department) {
                    if (($department['type'] ?? '') === 'department') {
                        $deptName = $department['name'];
                        $allDepartments->push($deptName);

                        $minutes = $department['stats']['total_spend_minutes'] ?? 0;

                        if (!isset($tempClientData[$clientName][$deptName])) {
                            $tempClientData[$clientName][$deptName] = 0;
                        }

                        $tempClientData[$clientName][$deptName] += abs($minutes);
                    }
                }
            }
        }

        $this->categories = $allDepartments->unique()->filter()->sort()->values()->toArray();
        $this->clientRows = $tempClientData;
    }

    public function collection()
    {
        $rows = [];

        foreach ($this->clientRows as $clientName => $depts) {
            $row = ['client_name' => $clientName];
            $totalMinutes = 0;

            foreach ($this->categories as $deptName) {
                $minutes = $depts[$deptName] ?? 0;
                $totalMinutes += $minutes;
                $row[$deptName] = $this->formatMinutes($minutes);
            }

            $row['total_hrs'] = $this->formatMinutes($totalMinutes);
            $rows[] = $row;
        }

        return collect($rows);
    }

    public function headings(): array
    {
        return array_merge(['Client / Project'], $this->categories, ['Total Hrs Spend']);
    }

    private function formatMinutes($mins)
    {
        $mins = (int) $mins;
        if ($mins === 0) return '0h 0m';
        $hours = floor($mins / 60);
        $m = $mins % 60;
        return "{$hours}h {$m}m";
    }
}
