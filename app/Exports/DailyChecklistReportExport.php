<?php

namespace App\Exports;

use Illuminate\Support\Collection;
use Maatwebsite\Excel\Concerns\FromCollection;
use Maatwebsite\Excel\Concerns\WithHeadings;
use Maatwebsite\Excel\Concerns\WithMapping;
use Maatwebsite\Excel\Concerns\WithColumnWidths;
use Maatwebsite\Excel\Concerns\WithStyles;
use PhpOffice\PhpSpreadsheet\Worksheet\Worksheet;
use PhpOffice\PhpSpreadsheet\Style\Alignment;

class DailyChecklistReportExport implements FromCollection, WithHeadings, WithMapping, WithColumnWidths, WithStyles
{
    protected Collection $tasks;
    private int $rowNumber = 0; // To track current row for styling
    private array $headerRows = []; // To store which rows are section headers

    protected array $statusMap = [
        'assigned'     => 'Assigned',
        'in_progress'  => 'In Progress',
        'submitted'    => 'Submitted',
        'in_qa'        => 'In Validation',
        'review'       => 'In Review',
        'in_review'    => 'In Review',
        'completed'    => 'Completed',
        'cancelled'    => 'Cancelled',
        'on_hold'      => 'On Hold',
        'blocked'      => 'Blocked',
    ];

    public function __construct(Collection $tasks)
    {
        $this->tasks = $tasks;
    }

    /**
     * Prepare the collection with Group Headers and Tasks.
     */
    public function collection()
    {
        $grouped = $this->tasks->groupBy(function ($task) {
            return $task->type->department->name ?? 'Unassigned';
        });

        $output = new Collection();
        $globalSrNo = 1;

        // Sort departments alphabetically (optional)
        $grouped = $grouped->sortKeys();

        foreach ($grouped as $departmentName => $tasks) {
            // 1. Push Department Header Row
            $output->push([
                'is_header' => true,
                'title' => "{$departmentName} ({$tasks->count()} Tasks)"
            ]);

            // 2. Push Task Rows
            foreach ($tasks as $task) {
                $task->sr_no = $globalSrNo++; // Assign Sr No dynamically
                $output->push($task);
            }
        }

        return $output;
    }

    public function headings(): array
    {
        return [
            'Sr No',
            'Ticket ID',
            'Task Received Date',
            'Task Title',
            'Client',
            'Count',
            'Status',
            'Description',
            'Due Date',
            'Completed On',
            'Blocker Text',
            'Assignee',
            'QA By',
            'Review By',
        ];
    }

    public function columnWidths(): array
    {
        return [
            'A' => 6,
            'B' => 10,
            'C' => 12,
            'D' => 40,
            'E' => 15,
            'F' => 10,
            'G' => 15,
            'H' => 60,
            'I' => 12,
            'J' => 12,
            'K' => 20,
            'L' => 15,
            'M' => 15,
            'N' => 15,
        ];
    }

    public function map($row): array
    {
        // Check if this is a Department Header Row (array)
        if (is_array($row) && isset($row['is_header'])) {
            return [$row['title']];
        }

        // It is a Task Object
        $task = $row;
        $dateFormat = fn($d) => ($d instanceof \Carbon\Carbon) ? $d->format('d-M-Y') : '-';

        return [
            $task->sr_no,           // Sr No (Calculated in collection)
            $task->id,              // Ticket ID
            $dateFormat($task->created_at),
            $task->title,
            $task->client->name ?? '-',
            ($task->current_count ?? 0) . ' / ' . ($task->target_count ?? 0),
            $this->statusMap[$task->status] ?? $task->status,
            $task->description ?? '-',
            $dateFormat($task->due_date),
            $dateFormat($task->completed_at),
            $task->blocker_text ?? ($task->is_blocked ? 'Blocked' : '-'),
            $task->assignee->name ?? '-',
            $task->qaReviewer->name ?? '-',
            $task->approver->name ?? '-',
        ];
    }

    public function styles(Worksheet $sheet)
    {
        $styles = [
            1 => ['font' => ['bold' => true]],
            'D:H' => ['alignment' => ['wrapText' => true, 'vertical' => 'top']],
            'A:N' => ['alignment' => ['vertical' => 'top']],
        ];

        $currentRow = 2;
        $grouped = $this->tasks->groupBy(function ($task) {
            return $task->type->department->name ?? 'Unassigned';
        })->sortKeys();

        foreach ($grouped as $dept => $tasks) {
            // This is a Header Row
            $styles[$currentRow] = [
                'font' => ['bold' => true, 'size' => 12, 'color' => ['rgb' => 'FFFFFF']],
                'fill' => [
                    'fillType' => \PhpOffice\PhpSpreadsheet\Style\Fill::FILL_SOLID,
                    'startColor' => ['rgb' => '4472C4'] // Blue background
                ],
                'alignment' => ['horizontal' => 'left']
            ];

            // Merge Cells A to N for the header row
            $sheet->mergeCells("A{$currentRow}:N{$currentRow}");

            $currentRow++; // Move past header

            // Move past all tasks in this group
            $currentRow += $tasks->count();
        }

        return $styles;
    }
}