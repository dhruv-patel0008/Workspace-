<?php
// app/Imports/UsersImport.php

namespace App\Imports;

use App\Models\User;
use App\Models\Department;
use Illuminate\Support\Arr;
use Illuminate\Support\Str;
use Illuminate\Support\Collection;
use Maatwebsite\Excel\Concerns\ToCollection;
use Maatwebsite\Excel\Concerns\WithHeadingRow;
use Spatie\Permission\Models\Role;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Facades\DB;
use Symfony\Component\Console\Output\OutputInterface;

class UsersImport implements ToCollection, WithHeadingRow
{
    protected ?OutputInterface $out;

    // Map common header variations → our normalized keys
    protected array $headerMap = [
        'name'             => ['name', 'full name', 'employee name'],
        'role'             => ['role', 'role name', 'rolename'],
        'email'            => ['email', 'email address'],
        'employee_id'      => ['employee id', 'employee_id', 'emp id', 'empid'],
        'department_name'  => ['department', 'department name', 'dept', 'dept name'],
        'designation'      => ['designation', 'title', 'job title'],
        'manager_name'     => ['manager', 'manager name', 'reporting manager', 'reports to'],
        'is_head'          => ['is head', 'is_head', 'head', 'is department head'],
    ];

    public function __construct(?OutputInterface $out = null)
    {
        $this->out = $out;
    }

    public function headingRow(): int
    {
        return 1; // first row has headers
    }

    public function collection(Collection $rows)
    {
        if ($rows->isEmpty()) {
            $this->log('No rows to import.');
            return;
        }

        // Normalize headers and rows to consistent keys
        $normalized = $this->normalizeRows($rows);

        // Preload department id map (name → id)
        $deptIdByName = Department::query()
            ->select('id', 'name')
            ->get()
            ->mapWithKeys(fn($d) => [mb_strtolower(trim($d->name)) => $d->id])
            ->all();

        // Build a live map of user name → id and email → id from DB (for manager resolution)
        $existingUsers = User::query()->select('id', 'name', 'email')->get();
        $userIdByEmail = $existingUsers->mapWithKeys(fn($u) => [mb_strtolower(trim($u->email)) => $u->id])->all();
        $userIdByName  = $existingUsers->mapWithKeys(fn($u) => [mb_strtolower(trim($u->name))  => $u->id])->all();

        // Pass 1: upsert users (without manager_id), assign base attributes + department_id + is_department_head
        DB::transaction(function () use (
            $normalized,
            &$userIdByEmail,
            &$userIdByName,
            $deptIdByName
        ) {
            foreach ($normalized as $i => $data) {
                // Basic validation (email required)
                $v = Validator::make($data, [
                    'email' => 'required|email',
                    'name'  => 'required|string',
                ]);

                if ($v->fails()) {
                    $this->log("Row " . ($i + 2) . " skipped: " . implode('; ', $v->errors()->all())); // +2 for heading + 1-index
                    continue;
                }

                $emailKey = mb_strtolower(trim($data['email']));
                $deptId = null;
                if (!empty($data['department_name'])) {
                    $deptKey = mb_strtolower(trim($data['department_name']));
                    $deptId = $deptIdByName[$deptKey] ?? null;
                }

                // is_department_head: 1/true/yes => 1, else 0
                $isHead = self::toBool($data['is_head'] ?? null) ? 1 : 0;

                // Upsert by email
                $user = User::query()->updateOrCreate(
                    ['email' => $data['email']],
                    [
                        'name'               => $data['name'] ?? null,
                        'employee_id'        => $data['employee_id'] ?? null,
                        'department_id'      => $deptId,
                        'designation'        => $data['designation'] ?? null,
                        'is_department_head' => $isHead,
                        'password'           => "1"
                        // DO NOT set manager_id yet (pass 2)
                    ]
                );

                // Update in-memory maps
                $userIdByEmail[$emailKey] = $user->id;
                $userIdByName[mb_strtolower(trim($user->name))] = $user->id;

                // Assign role if provided
                if (!empty($data['role'])) {
                    $roleName = trim($data['role']);
                    // Create role if not exists (Spatie)
                    $role = Role::findOrCreate($roleName);
                    if (!$user->hasRole($roleName)) {
                        $user->assignRole($role);
                    }
                }
            }
        });

        // Pass 2: resolve manager_id by manager name (from DB or from same sheet)
        DB::transaction(function () use ($normalized, $userIdByName) {
            foreach ($normalized as $i => $data) {
                if (empty($data['manager_name']) || empty($data['email'])) {
                    continue;
                }

                $managerKey = mb_strtolower(trim($data['manager_name']));
                $managerId  = $userIdByName[$managerKey] ?? null;

                if (!$managerId) {
                    // As a fallback: try to find in DB now (in case name changed)
                    $managerId = User::query()
                        ->whereRaw('LOWER(name) = ?', [$managerKey])
                        ->value('id');
                }

                if ($managerId) {
                    User::query()->where('email', $data['email'])->update([
                        'manager_id' => $managerId,
                    ]);
                } else {
                    // Not found → leave manager_id as null
                    $this->log("Row " . ($i + 2) . ": manager '{$data['manager_name']}' not found → manager_id left null.");
                }
            }
        });

        $this->log('Done.');
    }

    /** Normalize headers and rows into consistent keys defined by $headerMap */
    protected function normalizeRows(Collection $rows): array
    {
        // Map actual sheet headers to normalized keys
        $firstRow = $rows->first();
        $headerKeys = array_keys($firstRow?->toArray() ?? []);

        $normalizedHeader = [];
        foreach ($headerKeys as $key) {
            $norm = $this->normalizeHeader($key);
            $normalizedHeader[$key] = $norm ?? Str::slug($key, '_'); // fallback
        }

        $out = [];
        foreach ($rows as $row) {
            $r = [];
            foreach ($row->toArray() as $k => $v) {
                $nk = $normalizedHeader[$k] ?? $k;
                $r[$nk] = is_string($v) ? trim($v) : $v;
            }
            // Keep only keys we care about (plus email/name safety)
            $r = [
                'name'            => $r['name'] ?? null,
                'role'            => $r['role'] ?? null,
                'email'           => $r['email'] ?? null,
                'employee_id'     => $r['employee_id'] ?? null,
                'department_name' => $r['department_name'] ?? null,
                'designation'     => $r['designation'] ?? null,
                'manager_name'    => $r['manager_name'] ?? null,
                'is_head'         => $r['is_head'] ?? null,
            ];
            $out[] = $r;
        }
        return $out;
    }

    protected function normalizeHeader(string $header): ?string
    {
        $h = mb_strtolower(trim($header));
        foreach ($this->headerMap as $target => $aliases) {
            foreach ($aliases as $alias) {
                if ($h === mb_strtolower($alias)) {
                    return $target;
                }
            }
        }
        return null;
    }

    protected static function toBool($value): bool
    {
        if ($value === null) return false;
        $v = is_string($value) ? mb_strtolower(trim($value)) : $value;

        // Accept 1/true/yes/y, and non-zero numbers as true
        if (in_array($v, ['1', 'true', 'yes', 'y'], true)) return true;
        if (is_numeric($v)) return ((float)$v) != 0.0;

        return false;
    }

    protected function log(string $msg): void
    {
        if ($this->out) {
            $this->out->writeln($msg);
        }
    }
}