<?php

namespace App\Http\Controllers;

use App\Http\Requests\TaskRequest;
use App\Models\Client;
use App\Models\Department;
use Illuminate\Support\Facades\Cache;
use App\Models\Logs\TaskStatusLog;
use App\Models\Task;
use App\Models\TaskComment;
use App\Models\TaskType;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Arr;
use Illuminate\Support\Str;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;

class TaskController extends Controller
{
    /* =========================
       Inertia page endpoints
       ========================= */

    // GET /tasks
    public function indexView(): Response
    {
        $departments = Department::orderBy('name')->get(['id', 'name']);
        $taskTypes = TaskType::orderBy('name')->get(['id', 'name']);
        return Inertia::render('tasks/index', [
            'departments' => $departments,
            'taskTypes' => $taskTypes,
        ]);
    }

    public function myTaskView(): Response
    {
        $departments = Department::orderBy('name')->get(['id', 'name']);
        $taskTypes = TaskType::where('department_id', Auth::user()->department_id)
            ->orderBy('name')
            ->get(['id', 'name']);
        return Inertia::render('tasks/my-task', [
            'departments' => $departments,
            'taskTypes' => $taskTypes,
        ]);
    }

    public function taskOverview(): Response
    {

        return Inertia::render('tasks/overview', []);
    }

    // GET /tasks/create
    public function createView(): Response
    {
        $clients = Client::active()->orderBy('name')->get(['id', 'name']);

        $users = User::active()->whereIn('id', Auth::user()->managedPeople()->pluck('id')->all())->orderBy('name')->get(['id', 'name', 'department_id']);

        $headsAndLeads = User::active()
            ->where(function ($q) {
                $q->where('is_team_lead', true)
                    ->orWhere('is_department_head', true)
                    ->orWhere('id', Auth::id());
            })
            ->orderBy('name')
            ->get(['id', 'name','department_id']);

        if(Auth::user()->department_id){
            $selfTaskTypes = TaskType::with(['department'])
                ->where('department_id', Auth::user()->department_id)
                ->orderBy('name')
            ->get();
        }
        else{
            $selfTaskTypes = collect();
        }

        $otherTaskTypes = TaskType::when(!Auth::user()->can('task_types.consume_all'), function ($q) use ($users) {
                $q->whereIn('department_id', $users->pluck('department_id'));
            })
            ->with(['department'])
            ->whereNotIn('id', $selfTaskTypes->pluck('id')->all())
            ->orderBy('name')
            ->get();

        $taskTypes = $selfTaskTypes->concat($otherTaskTypes);

        $enforceServiceRules = (bool) config('tasks.enforce_service_rules', false);

        // Map client_id => [task_type_id, ...] for service rule enforcement on the frontend
        $clientServiceMap = [];
        if ($enforceServiceRules) {
            $clientServiceMap = Client::active()
                ->with('assigned_services.taskTypes:id')
                ->get(['id'])
                ->mapWithKeys(fn($c) => [
                    $c->id => $c->assigned_services->flatMap(fn($s) => $s->taskTypes->pluck('id'))->unique()->values()
                ])->toArray();
        }

        return Inertia::render('tasks/create', [
            'clients'             => $clients,
            'users'               => $users,
            'headsAndLeads'       => $headsAndLeads,
            'taskTypes'           => $taskTypes,
            'enforceServiceRules' => $enforceServiceRules,
            'clientServiceMap'    => $clientServiceMap,
        ]);
    }

    // GET /tasks/{task}/edit
    public function editView(Task $task): Response
    {
        if (!Auth::user()->can('tasks.edit_others') && $task->assignee_id != Auth::id()) {
            abort(403);
        }

        $clients = Client::orderBy('name')->get();

        $managedIds = Auth::user()->managedPeople()->pluck('id')->all();
        $users = User::where(function ($q) use ($managedIds, $task) {
                $q->whereIn('id', $managedIds)->orWhere('id', $task->assignee_id);
            })
            ->where(function ($q) use ($task) {
                $q->where('status', 'active')->orWhere('id', $task->assignee_id);
            })
            ->orderBy('name')
            ->get(['id', 'name', 'department_id']);

        $headsAndLeads = User::where(function ($q) use ($task) {
                $q->where('is_team_lead', true)
                    ->orWhere('is_department_head', true)
                    ->orWhere('id', Auth::id())
                    ->orWhere('id', $task->assigned_by_id);
            })
            ->where(function ($q) use ($task) {
                $q->where('status', 'active')->orWhere('id', $task->assigned_by_id);
            })
            ->orderBy('name')
            ->get(['id', 'name','department_id']);

        $taskTypes = TaskType::when(!Auth::user()->can('task_types.consume_all'), function ($q) use($users) {
            $q->whereIn('department_id', $users->pluck('department_id'));
        })
            ->with(['department'])
            ->orderBy('name')
            ->get();

        $enforceServiceRules = (bool) config('tasks.enforce_service_rules', false);

        $clientServiceMap = [];
        if ($enforceServiceRules) {
            $clientServiceMap = Client::with('services.taskTypes:id')
                ->get(['id'])
                ->mapWithKeys(fn($c) => [
                    $c->id => $c->assigned_services->flatMap(fn($s) => $s->taskTypes->pluck('id'))->unique()->values()
                ])->toArray();
        }

        $task->load(['type', 'assignee', 'assignedBy', 'client', 'parent', 'dependsOn', 'children', 'comments.author', 'comments.attachments']);
        return Inertia::render('tasks/edit', [
            'task'                => $task,
            'clients'             => $clients,
            'users'               => $users,
            'taskTypes'           => $taskTypes,
            'headsAndLeads'       => $headsAndLeads,
            'enforceServiceRules' => $enforceServiceRules,
            'clientServiceMap'    => $clientServiceMap,
        ]);
    }

    /* =========================
       JSON API endpoints
       (for shadcn data table & forms)
       Prefix these in api.php (e.g., /api/tasks)
       ========================= */

    // GET /api/tasks
   public function index(Request $request)
    {
        $includeArchived = $request->input('archived', 'active') == 'archived';
        $isOverdue = filter_var($request->input('overdue', false), FILTER_VALIDATE_BOOLEAN); // <-- NEW
        $isFlagged = filter_var($request->input('flagged', false), FILTER_VALIDATE_BOOLEAN);

        $archiveDays = (int) config('tasks.archive_days', 0);
        $archiveStatuses = (array) config('tasks.archive_statuses', []);

        $query = Task::query()
            ->with(['type', 'type.department', 'assignee', 'assignedBy', 'client', 'parent', 'dependsOn'])
            ->join('clients', 'clients.id', '=', 'tasks.client_id')
            ->join('users as assignees', 'assignees.id', '=', 'tasks.assignee_id')
            ->select('tasks.*')
            ->when($request->filled('status'), fn($q) => $q->where('tasks.status', $request->query('status')))
            ->when($request->filled('priority'), fn($q) => $q->where('tasks.priority', $request->query('priority')))
            ->when($request->filled('taskType'), fn($q) => $q->where('tasks.type_id', $request->integer('taskType')))
            ->when($request->filled('client'), fn($q) => $q->where('tasks.client_id', $request->integer('client')))
            ->when($request->filled('assignee'), fn($q) => $q->where('tasks.assignee_id', $request->integer('assignee')))
            ->when($request->filled('q'), function ($q) use ($request) {
                $term = '%' . str_replace('%', '\%', $request->query('q')) . '%';
                $q->where(function ($qq) use ($term) {
                    $qq->where('tasks.title', 'like', $term)->orWhere('tasks.description', 'like', $term);
                });
            });

        if ($request->filled('department')) {
            $query->whereHas('type', fn($q) => $q->where('department_id', $request->integer('department')));
        }

        if ($request->filled('created_at')) {
            $range = json_decode($request->query('created_at'));
            if ($range && isset($range->from) && isset($range->to)) {
                $from = Carbon::parse($range->from)->startOfDay();
                $to   = Carbon::parse($range->to)->endOfDay();
                $query->whereBetween('tasks.created_at', [$from, $to]);
            }
        }

        if ($request->filled('due_date')) {
            $range = json_decode($request->query('due_date'));
            if ($range && isset($range->from) && isset($range->to)) {
                $from = Carbon::parse($range->from)->startOfDay();
                $to   = Carbon::parse($range->to)->endOfDay();
                $query->whereBetween('tasks.due_date', [$from, $to]);
            }
        }

        // --- NEW: Overdue Filter Logic ---
        if ($isOverdue) {
            $query->whereDate('tasks.due_date', '<', Carbon::today())
                  ->whereNotIn('tasks.status', ['completed', 'cancelled']);
        }

        if ($isFlagged) {
            $query->where('tasks.is_flagged', true);
        }

        if (!$includeArchived && $archiveDays > 0 && !empty($archiveStatuses)) {
            $archiveBefore = now()->subDays($archiveDays);
            $archiveDateExpr = DB::raw("COALESCE(tasks.completed_at, tasks.updated_at, tasks.created_at)");

            $query->where(function ($q) use ($archiveStatuses, $archiveDateExpr, $archiveBefore) {
                $q->whereNotIn('tasks.status', $archiveStatuses)
                  ->orWhere($archiveDateExpr, '>=', $archiveBefore);
            });
        }

        $user = Auth::user();
        $managedIds = $user->managedPeople(true, Auth::user()->can('tasks.department_level'))->pluck('id')->all();
        $managedIds[] = Auth::id();

        $perPage = min(max((int)$request->query('per_page', 100), 1), 1000);
        $mode = $request->input('mode', 'managed');

        if ($mode == 'personal') {
            $canQa      = $user->can('tasks.perform_qa');
            $canApprove = $user->can('tasks.perform_review');

            if ($canQa || $canApprove) {
                $filterStatus = [];
                if ($canQa)      $filterStatus[] = 'submitted';
                if ($canQa)      $filterStatus[] = 'in_qa';
                if ($canApprove) $filterStatus[] = 'in_review';

                $query->where(function ($q) use ($user, $managedIds, $filterStatus) {
                    $q->where('tasks.assignee_id', $user->id)
                        ->orWhere(function ($q2) use ($managedIds, $filterStatus, $user) {
                            $q2->whereIn('tasks.status', $filterStatus)
                            ->where(function($q3) use ($managedIds, $user) {
                                if (!empty($managedIds)) {
                                    $q3->whereIn('tasks.assignee_id', $managedIds);
                                }
                                $q3->orWhere('tasks.assigned_by_id', $user->id);
                            });
                        });
                });
            } else {
                $query->where('tasks.assignee_id', $user->id);
            }

        } elseif ($mode == 'overview') {
            $query->where(function($q) use ($managedIds, $user) {
                $q->whereIn('tasks.assignee_id', $managedIds)
                ->orWhere('tasks.assigned_by_id', $user->id);
            });

            $perPage = 500;
        } else {
            $query->where(function($q) use ($managedIds, $user) {
                $q->whereIn('tasks.assignee_id', $managedIds)
                ->orWhere('tasks.assigned_by_id', $user->id);
            });
        }

        $sortMap = [
            'title' => 'tasks.title',
            'client' => 'clients.name',
            'status' => 'tasks.status',
            'assignee' => 'assignees.name',
            'priority' => 'tasks.priority',
            'due_date' => 'tasks.due_date',
        ];
        $sort = $sortMap[$request->query('sort', 'created_at')] ?? 'created_at';
        $dir = $request->query('dir') === 'asc' ? 'asc' : 'desc';

        if($sort == 'created_at'){
            $query->orderByRaw("CASE WHEN tasks.status = 'completed' or tasks.status = 'cancelled' THEN 1 ELSE 0 END ASC");
        }

        $query->orderBy($sort, $dir);

        return response()->json(
            $query->paginate($perPage)
        );
    }

    private function checkServiceRule(TaskRequest $request): bool
    {
        if (!config('tasks.enforce_service_rules', false)) return true;
        if (!$request->filled('client_id') || !$request->filled('type_id')) return true;

        $client = Client::with('assigned_services.taskTypes:id')->find($request->integer('client_id'));
        if (!$client) return true;

        $allowedTypeIds = $client->assigned_services
            ->flatMap(fn($s) => $s->taskTypes->pluck('id'))
            ->unique();

        if ($allowedTypeIds->contains($request->integer('type_id'))) return true;

        // Check bypass code
        if ($request->filled('service_bypass_code') && $request->filled('bypass_user_id')) {
            $cacheKey = "service_bypass:{$request->bypass_user_id}:{$request->integer('type_id')}:{$request->integer('client_id')}";
            if (Cache::get($cacheKey) === strtoupper($request->service_bypass_code)) {
                Cache::forget($cacheKey);
                return true;
            }
        }

        return false;
    }

    // POST /api/tasks
    public function store(TaskRequest $request)
    {
        if (!$this->checkServiceRule($request)) {
            return back()->withErrors(['service_rule_violation' => 'Client does not have the service for the selected task type.']);
        }

        $data = $request->validated();
        $data['created_by'] = Auth::id(); // set creator to current user

        $task = Task::create($data);

        // save comments if provided
        if ($request->filled('comments') && is_array($request->input('comments'))) {
            $this->syncComments($task, $request->comments, Auth::id());
        }
        // save sub tasks if provided
        if ($request->filled('subTasks') && is_array($request->input('subTasks'))) {
            $this->saveSubtasks($task, $request->subTasks);
        }

        $redir_route = Auth::id() == $task->assignee_id ? 'mytasks.index' : 'tasks.index';

        return redirect()->route($redir_route)->with('success', 'New task created');
    }

    public function show(Task $task)
    {
        $task->load(['approver', 'qaReviewer', 'statusLogs', 'statusLogs.user', 'type', 'type.department', 'assignee', 'assignedBy' , 'client', 'parent', 'dependsOn', 'children', 'comments.author', 'comments.attachments', 'creator', 'feedbacks', 'feedbacks.fromUser', 'flaggedByUser']);

        $task->estimated_hours = round(($task->estimated_hours ?? 0));
        $task->time_spent_hours = ($task->timeSpentInProgressMinutes() * -1);

        return Inertia::render('tasks/show', [
            'task' => $task,
        ]);
    }

    // PUT/PATCH /api/tasks/{task}
    public function update(TaskRequest $request, Task $task)
    {
        if (!Auth::user()->can('tasks.edit_others') && $task->assignee_id != Auth::id()) {
            abort(403);
        }

        if (!$this->checkServiceRule($request)) {
            return back()->withErrors(['service_rule_violation' => 'Client does not have the service for the selected task type.']);
        }

        $task->update($request->validated());

        // sync comments if provided
        if ($request->filled('comments') && is_array($request->input('comments'))) {
            $this->syncComments($task, $request->comments, Auth::id());
        }

        $redir_route = Auth::id() == $task->assignee_id ? 'mytasks.index' : 'tasks.index';

        return redirect()->route($redir_route)->with('success', 'Task details updated');
    }

    // DELETE /api/tasks/{task}
    public function destroy(Task $task)
    {
        if($task->assignee_id != Auth::id() && !Auth::user()->can('is_admin')){
            abort(403);
        }

        $task->delete();
        return redirect()->route('tasks.index')->with('success', 'Task deleted');
    }

    public function changeCount(Request $request, Task $task)
    {
        $newCount = $request->input('count');

        if (!isset($newCount) || $newCount < 0) {
            return response()->json(['message' => 'Invalid input'], 200);
        }

        $task->current_count = $newCount;
        $task->save();

        return response()->json(['message' => 'Count updated'], 200);
    }

    public function changeStatus(Request $request, Task $task)
    {
        if (!Auth::user()->can('tasks.edit_others') && $task->assignee_id != Auth::id()) {
            return back()->with('error', 'You do not have permission to change this task status');
        }

        if (
            (in_array($task->status, ['submitted', 'in_qa']) && !Auth::user()->can('tasks.perform_qa')) ||
            ($task->status == 'in_review' && !Auth::user()->can('tasks.perform_review'))
        ) {
            return back()->with('error', 'You do not have permission to change this task status');
        }

        $request->validate([
            'status' => 'required|string|in:' . implode(',', array_keys(config('tasks.statuses'))),
        ]);

        $oldStatus = $task->status;
        $newStatus = $request->input('status');

        if ($oldStatus === $newStatus) {
            // return response()->json(['message' => 'Status is already ' . $newStatus], 200);
            return back(303)->with('error', 'Status is already ' . $newStatus);
        }

        if ($newStatus === 'in_progress') {
            $running_tasks = Task::where('assignee_id', $task->assignee_id)
                ->where('status', 'in_progress')
                ->update(['status' => 'assigned']);

            if (empty($task->start_date)) {
                $task->start_date = now();
            }
        }

        if ($oldStatus === 'in_qa') {
            $task->qa_review_by = Auth::id();
            $task->qa_status = $newStatus === 'in_review' ? 'approved' : 'rework';
            $task->qa_reviewed_on = now();
        }

        if ($oldStatus === 'in_review') {
            $task->approved_by = Auth::id();
            $task->approved_at = now();
            $task->qa_status = $newStatus === 'completed' ? 'approved' : 'rework';
        }

        if ($newStatus === 'submitted' && empty($task->type->require_qa)) {
            $newStatus = 'in_review';
            $task->qa_review_by = Auth::id();
            $task->qa_status = 'approved';
            $task->qa_reviewed_on = now();
        }

        if ($newStatus === 'in_review' && !empty($task->type->skipped_hod_review)) {
            $newStatus = 'completed';
            $task->approved_by = Auth::id();
            $task->approved_at = now();
            $task->qa_status = 'approved';
        }

        if (in_array($newStatus, ['completed', 'cancelled'])) {
            $task->completed_at = now();
        }

        $task->status = $newStatus;
        $task->save();

        // return response()->json(['message' => 'Status updated'], 200);
        return back(303)->with('success', 'Status updated');
    }

    public function toggleFlag(Request $request, Task $task)
    {
        if (!Auth::user()->can('tasks.flag_task')) {
            return back()->with('error', 'You do not have permission to flag tasks');
        }

        $task->is_flagged = !$task->is_flagged;
        $task->flagged_by = $task->is_flagged ? Auth::id() : null;
        $task->flagged_at = $task->is_flagged ? now() : null;
        $task->save();

        return back(303)->with('success', $task->is_flagged ? 'Task flagged for review' : 'Flag removed');
    }

    /**
     * Sync comments to match the single incoming array.
     * Any existing comments not referenced by an incoming valid ID will be deleted.
     *
     * Payload shape per item:
     * - id?: int                       // if present and belongs to this task -> update, else ignored
     * - body?: string                  // for create: required & non-empty; for update: optional
     * - attachments?: File[]           // only used on create
     * - add_attachments?: File[]       // used on update
     * - remove_attachment_ids?: int[]  // used on update
     *
     * Returns summary arrays of ids.
     */
    protected function syncComments(Task $task, $incoming, int $authorId): array
    {
        $created = [];
        $kept    = [];
        $deleted = [];
        $skipped = [];

        // Normalize incoming
        $items = is_array($incoming) ? array_values(array_filter($incoming, 'is_array')) : [];

        // Load current comments
        $existing = $task->comments()->pluck('id'); // lightweight list of IDs
        $existingSet = $existing->flip();           // id => index map for O(1) checks

        $keepIds = [];

        foreach ($items as $idx => $item) {
            $hasId = isset($item['id']) && is_numeric($item['id']);
            if ($hasId) {
                $id = (int)$item['id'];
                if ($existingSet->has($id)) {
                    // KEEP only — no updates (ignore body/attachments)
                    $keepIds[] = $id;
                    $kept[] = $id;
                    continue;
                }
            }

            // CREATE path (no id)
            $body = isset($item['body']) ? trim((string)$item['body']) : '';

            $comment = new TaskComment([
                'body'      => $body,
                'author_id' => $authorId,
            ]);
            $task->comments()->save($comment);

            // attachments[] only on create
            if (!empty($item['attachments']) && is_array($item['attachments'])) {

                $attached_files = collect($item['attachments'])->pluck('blob')->filter()->toArray();

                foreach ($attached_files as $file) {
                    // accept only UploadedFile-like objects
                    if (!is_object($file) || !method_exists($file, 'storeAs')) {
                        $skipped[] = ['at' => $idx, 'reason' => 'invalid_attachment'];
                        continue;
                    }
                    // Generate a unique filename while preserving the original extension
                    $originalName = $file->getClientOriginalName();
                    $extension = $file->getClientOriginalExtension();
                    $uniqueName = uniqid('', true) . '.' . $extension;
                    $path = $file->storeAs('attachments', $uniqueName, 'public');
                    $url = Storage::url($path);
                    $comment->attachments()->create([
                        'filename' => $originalName, // Save original filename in DB
                        'url'      => $url,         // Save unique path
                    ]);
                }
            }

            $created[] = $comment->id;
            $keepIds[] = $comment->id;
        }

        // DELETE anything existing that's not kept
        $toDelete = $existing->diff($keepIds)->values();
        if ($toDelete->isNotEmpty()) {
            $comments = $task->comments()->with('attachments')->whereIn('id', $toDelete)->get();
            foreach ($comments as $comment) {
                foreach ($comment->attachments as $att) {
                    if ($att->url && Storage::exists($att->url)) {
                        Storage::delete($att->url);
                    }
                }
                $comment->attachments()->delete();
                $comment->delete();
                $deleted[] = $comment->id;
            }
        }

        return compact('created', 'kept', 'deleted', 'skipped');
    }
    public function saveSubtasks(Task $task, array $subtasks): array
    {
        return DB::transaction(function () use ($task, $subtasks) {
            // Normalize + keep only array items with at least a title (adjust as needed)
            $items = collect($subtasks)
                ->filter(fn($i) => is_array($i) && Arr::get($i, 'title') !== null)
                ->values();

            // Build a "base" clone of the parent with selected fields excluded
            // replicate() avoids copying PK/timestamps and is cleaner than toArray+diff
            $exclude = ['id', 'title', 'description', 'assignee_id', 'due_date', 'estimated_hours', 'target_count'];
            $idMap   = [];   // temp-id  => Task model
            $depMap  = [];   // temp-id  => depends_on temp-id

            foreach ($items as $item) {
                // allow client to omit id; generate a temp id for dependency mapping
                $tmpId = Arr::get($item, 'id', (string) Str::uuid());

                /** @var \App\Models\Task $new */
                $new = $task->replicate($exclude);

                // Prefer array_key_exists/Arr::has over empty() so that 0/false are respected
                $new->title           = Arr::get($item, 'title', '');
                $new->description     = Arr::get($item, 'description', '');
                $new->assignee_id     = Arr::has($item, 'assignee_id')
                    ? $item['assignee_id']
                    : $task->assignee_id;
                $new->due_date        = Arr::has($item, 'due_date')
                    ? $item['due_date']
                    : $task->due_date;
                $new->estimated_hours = Arr::get($item, 'estimated_hours');
                $new->type_id         = Arr::get($item, 'subtask_type_id');
                $new->target_count    = Arr::get($item, 'target_count');

                // Per-subtask attributes
                $new->send_client_email = false;
                $new->parent_task_id    = $task->id;

                // Save first so we have a DB id for later dependency linking
                $new->save();

                $idMap[$tmpId] = $new;

                // Capture dependency mapping only if provided
                if (Arr::has($item, 'depends_on')) {
                    $depMap[$tmpId] = $item['depends_on'];
                }
            }

            // Second pass: wire up dependencies (assumes single dependency id)
            foreach ($depMap as $id => $dependsOn) {
                if (isset($idMap[$id], $idMap[$dependsOn])) {
                    $idMap[$id]->depends_on_task_id = $idMap[$dependsOn]->id;
                    $idMap[$id]->save();
                }
            }

            // Return created subtasks (or adjust to what your caller expects)
            return collect($idMap)->values()->all();
        });
    }
}
