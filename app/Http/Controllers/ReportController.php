<?php

namespace App\Http\Controllers;

use App\Models\Department;
use App\Models\FeedbackEmailLog;
use App\Models\SlaPolicy;
use App\Models\TaskType;
use App\Models\User;
use App\Services\TaskReportService;
use App\Services\UserReportService;
use App\Services\BlockerTaskReportService;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ReportController extends Controller
{
    // Dependency Injection
    public function __construct(
        protected TaskReportService $taskReportService,
        protected UserReportService $userReportService,
        protected BlockerTaskReportService $blockerTaskReportService
    ) {}

    /* -------------------------------------------------------------------------- */
    /* Checklist Report                             */
    /* -------------------------------------------------------------------------- */

    public function checklistReport(): Response
    {
        return Inertia::render('reports/tasks-report', [
            'departments' => Department::orderBy('name')->get(['id', 'name']),
            'taskTypes' => TaskType::orderBy('name')->get(['id', 'name']),
        ]);
    }

    public function checklistReportData(Request $request)
    {
        // Delegating logic to service
        $data = $this->taskReportService->getChecklistData($request);
        return response()->json($data);
    }

    /* -------------------------------------------------------------------------- */
    /* User Task Report                              */
    /* -------------------------------------------------------------------------- */

    public function userTaskReport(): Response
    {
        return Inertia::render('reports/user-tasks-report', [
            'departments' => Department::orderBy('name')->get(['id', 'name']),
            'taskTypes' => TaskType::orderBy('name')->get(['id', 'name']),
        ]);
    }

    public function userBasedTaskReport(Request $request)
    {
        // Delegating logic to service
        $data = $this->userReportService->getUserTaskData($request);
        return response()->json($data);
    }

    /* -------------------------------------------------------------------------- */
    /* SLA Policy List Report                           */
    /* -------------------------------------------------------------------------- */

    public function slapolicylistReport(): Response
    {
        try {
            return Inertia::render('reports/slapolicy-report', [
                'departments' => Department::orderBy('name')->get(['id', 'name']),
                'taskTypes' => TaskType::with('slaPolicy')->orderBy('name')->get(['id', 'name', 'sla_policy_id']),
                'slaPolicies' => SlaPolicy::orderBy('name')->get(['id', 'name', 'working_minutes']),
                'users' => User::active()->orderBy('name')->get(['id', 'name']),
            ]);
        } catch (\Exception $e) {
            \Log::error('Error in slapolicylistReport: ' . $e->getMessage());
            return Inertia::render('reports/slapolicy-report', [
                'departments' => [], 'taskTypes' => [], 'slaPolicies' => [], 'users' => [],
                'error' => 'An error occurred while loading the report.',
            ]);
        }
    }

    public function slaPolicyBasedTaskReport(Request $request)
    {
        // Delegating logic to service
        $data = $this->taskReportService->getSlaPolicyData($request);
        return response()->json($data);
    }

    /* -------------------------------------------------------------------------- */
    /* Employee Utilization Report                         */
    /* -------------------------------------------------------------------------- */

    public function employeeUtilizationReport(): Response
    {
        return Inertia::render('reports/employee-utilization-report', [
            'departments' => Department::orderBy('name')->get(['id', 'name']),
        ]);
    }

    public function employeeUtilizationReportData(Request $request)
    {
        $data = $this->userReportService->getUtilizationData($request);
        return response()->json($data);
    }

    /* -------------------------------------------------------------------------- */
    /* Customer Project Report                                                    */
    /* -------------------------------------------------------------------------- */

    public function customerProjectReport(): Response
    {
        return Inertia::render('reports/customer-project-report', [
            'departments' => Department::orderBy('name')->get(['id', 'name']),
        ]);
    }

    public function customerProjectReportData(Request $request, \App\Services\CustomerProjectReportService $service)
    {
        $data = $service->getReportData($request);
        return response()->json($data);
    }

    /* -------------------------------------------------------------------------- */
    /* Department Report                                                          */
    /* -------------------------------------------------------------------------- */

    public function departmentReport(): Response
    {
        return Inertia::render('reports/department-report', []);
    }

    public function departmentReportData(Request $request, \App\Services\DepartmentReportService $service)
    {
        $data = $service->getReportData($request);
        return response()->json($data);
    }

    /* -------------------------------------------------------------------------- */
    /* Client Detailed Report                                                     */
    /* -------------------------------------------------------------------------- */

    public function clientDetailedReport(): Response
    {
        return Inertia::render('reports/client-detailed-report');
    }

    public function clientDetailedReportData(Request $request, \App\Services\ClientDetailedReportService $service)
    {
        $data = $service->getReportData($request);
        return response()->json($data);
    }

    /* -------------------------------------------------------------------------- */
    /* User Detailed Report                                                       */
    /* -------------------------------------------------------------------------- */

    public function userDetailedReport(): Response
    {
        return Inertia::render('reports/user-detailed-report', [
            'departments' => Department::orderBy('name')->get(['id', 'name']),
        ]);
    }

    public function userDetailedReportData(Request $request, \App\Services\UserDetailedReportService $service)
    {
        $data = $service->getReportData($request);
        return response()->json($data);
    }

    /* -------------------------------------------------------------------------- */
    /* Blocker Text Report                                                        */
    /* -------------------------------------------------------------------------- */

    public function blockerReport(): Response
    {
        return Inertia::render('reports/blocker-report', [
            'departments' => Department::orderBy('name')->get(['id', 'name']),
            'taskTypes' => TaskType::orderBy('name')->get(['id', 'name']),
        ]);
    }

    public function blockerReportData(Request $request)
    {
        $data = $this->blockerTaskReportService->getBlockerData($request);
        return response()->json($data);
    }

    /* -------------------------------------------------------------------------- */
    /* Feedback Email Logs                                                        */
    /* -------------------------------------------------------------------------- */

    public function feedbackLogsReport(): Response
    {
        return Inertia::render('reports/feedback-logs-report', [
            'departments' => array_keys(config('feedback_departments', [])),
        ]);
    }

    public function feedbackLogsReportData(Request $request)
    {
        $query = FeedbackEmailLog::query()->with(['client:id,name,email', 'task:id,title']);

        if ($request->filled('q')) {
            $term = '%' . str_replace('%', '\%', $request->query('q')) . '%';
            $query->where(function ($q) use ($term) {
                $q->where('email', 'like', $term)
                    ->orWhereHas('client', function ($c) use ($term) {
                        $c->where('name', 'like', $term);
                    });
            });
        }

        if ($request->filled('department') && $request->query('department') !== 'all') {
            $query->where('department_key', $request->query('department'));
        }

        if ($request->filled('period') && $request->query('period') !== 'all') {
            $query->where('period', $request->query('period'));
        }

        $sortMap = [
            'client' => 'client_id',
            'department_key' => 'department_key',
            'period' => 'period',
            'sent_at' => 'sent_at',
        ];
        $sort = $sortMap[$request->query('sort', 'sent_at')] ?? 'sent_at';
        $dir = $request->query('dir') === 'asc' ? 'asc' : 'desc';
        $query->orderBy($sort, $dir);

        $perPage = min(max((int) $request->query('per_page', 25), 1), 1000);

        return response()->json($query->paginate($perPage));
    }
}