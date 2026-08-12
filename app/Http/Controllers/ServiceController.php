<?php

namespace App\Http\Controllers;

use App\Http\Requests\ServiceRequest;
use App\Models\Client;
use App\Models\Service;
use App\Models\TaskType;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class ServiceController extends Controller
{
    public function index(): Response
    {
        return Inertia::render('services/index');
    }

    public function tableData(Request $request)
    {
        $query = Service::withCount(['taskTypes', 'clients'])
            ->select('services.*');

        if ($request->filled('q')) {
            $term = '%' . str_replace('%', '\%', $request->query('q')) . '%';
            $query->where('services.name', 'like', $term);
        }

        $sortMap = [
            'name'       => 'services.name',
            'created_at' => 'services.created_at',
        ];
        $sort = $sortMap[$request->query('sort', 'name')] ?? 'services.name';
        $dir  = $request->query('dir') === 'desc' ? 'desc' : 'asc';
        $query->orderBy($sort, $dir);

        $perPage = min(max((int) $request->query('per_page', 25), 1), 100);

        return response()->json($query->paginate($perPage));
    }

    public function create(): Response
    {
        $taskTypes = TaskType::orderBy('name')->get(['id', 'name', 'department_id']);

        return Inertia::render('services/create', [
            'taskTypes' => $taskTypes,
        ]);
    }

    public function store(ServiceRequest $request): RedirectResponse
    {
        $data = $request->validated();
        $data['created_by'] = Auth::id();
        $taskTypeIds = $data['task_type_ids'] ?? [];
        unset($data['task_type_ids']);

        $service = Service::create($data);
        if (!empty($taskTypeIds)) {
            $service->taskTypes()->sync($taskTypeIds);
        }

        return redirect()->route('services.index')->with('success', 'Service created.');
    }

    public function edit(Service $service): Response
    {
        $service->load('taskTypes');
        $taskTypes = TaskType::orderBy('name')->get(['id', 'name', 'department_id']);

        return Inertia::render('services/edit', [
            'service'   => $service,
            'taskTypes' => $taskTypes,
        ]);
    }

    public function update(ServiceRequest $request, Service $service): RedirectResponse
    {
        $data = $request->validated();
        $taskTypeIds = $data['task_type_ids'] ?? [];
        unset($data['task_type_ids']);

        $service->update($data);
        $service->taskTypes()->sync($taskTypeIds);

        return redirect()->route('services.index')->with('success', 'Service updated.');
    }

    public function destroy(Service $service): RedirectResponse
    {
        try {
            $service->delete();
        } catch (\Exception $e) {
            return redirect()->route('services.index')
                ->with('error', 'Service could not be deleted.');
        }

        return redirect()->route('services.index')->with('success', 'Service deleted.');
    }

    /** POST /services/bulk-assign-task-types
     *  Body: { service_id: int, task_type_ids: int[] }
     *  Adds (not replaces) the given task types to the service.
     */
    public function bulkAssignTaskTypes(Request $request): RedirectResponse
    {
        $request->validate([
            'service_id'      => ['required', 'integer', 'exists:services,id'],
            'task_type_ids'   => ['required', 'array', 'min:1'],
            'task_type_ids.*' => ['integer', 'exists:task_types,id'],
        ]);

        $service = Service::findOrFail($request->service_id);
        $service->taskTypes()->syncWithoutDetaching($request->task_type_ids);

        return back()->with('success', 'Task types assigned to service.');
    }

    /** POST /services/bulk-assign-clients
     *  Body: { service_ids: int[], client_ids: int[] }
     *  Adds (not replaces) the given services to all listed clients.
     */
    public function bulkAssignClients(Request $request): RedirectResponse
    {
        $request->validate([
            'service_ids'   => ['required', 'array', 'min:1'],
            'service_ids.*' => ['integer', 'exists:services,id'],
            'client_ids'    => ['required', 'array', 'min:1'],
            'client_ids.*'  => ['integer', 'exists:clients,id'],
        ]);

        foreach ($request->client_ids as $clientId) {
            $client = Client::findOrFail($clientId);
            $client->assigned_services()->syncWithoutDetaching($request->service_ids);
        }

        return back()->with('success', 'Services assigned to clients.');
    }

    /** GET /api/services/bypass-code?task_type_id=X&client_id=Y
     *  Generates a one-time bypass code for the given context.
     *  Requires services.bypass_code permission.
     */
    public function getBypassCode(Request $request)
    {
        $request->validate([
            'task_type_id' => ['required', 'integer', 'exists:task_types,id'],
            'client_id'    => ['required', 'integer', 'exists:clients,id'],
        ]);

        $userId      = Auth::id();
        $taskTypeId  = $request->integer('task_type_id');
        $clientId    = $request->integer('client_id');
        $cacheKey    = "service_bypass:{$userId}:{$taskTypeId}:{$clientId}";

        $code = strtoupper(Str::random(8));
        Cache::put($cacheKey, $code, now()->addMinutes(15));

        return response()->json(['code' => $code]);
    }

    /** POST /api/services/verify-bypass-code
     *  Body: { task_type_id, client_id, code }
     *  Returns { valid: bool }. Consumes the code on success.
     */
    public function verifyBypassCode(Request $request)
    {
        $request->validate([
            'task_type_id' => ['required', 'integer'],
            'client_id'    => ['required', 'integer'],
            'user_id'      => ['required', 'integer'],
            'code'         => ['required', 'string'],
        ]);

        $cacheKey = "service_bypass:{$request->user_id}:{$request->task_type_id}:{$request->client_id}";
        $stored   = Cache::get($cacheKey);

        if ($stored && strtoupper($stored) === strtoupper($request->code)) {
            Cache::forget($cacheKey);
            return response()->json(['valid' => true]);
        }

        return response()->json(['valid' => false]);
    }
}
