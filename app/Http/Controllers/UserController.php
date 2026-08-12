<?php

namespace App\Http\Controllers;

use App\Models\Department;
use App\Models\User;
use Illuminate\Support\Facades\Hash;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;
use Spatie\Permission\Models\Role;
use Inertia\Response;

class UserController extends Controller
{
    public function index(): Response
    {
        return Inertia::render('users/index', [
            'departments' => Department::orderBy('name')->get(['id', 'name']),
            'roles'       => Role::orderBy('name')->get(['id', 'name']), // <-- new filter
        ]);
    }

    /* ---------- JSON feed consumed by React table ---------------- */
    public function tableData(Request $request)
    {
        $query = User::query()->with(['department', 'roles', 'manager'])->select('users.*');

        /* free-text search */
        if ($request->filled('q')) {
            $term = '%'.str_replace('%', '\%', $request->query('q')).'%';
            $query->where(function ($q) use ($term) {
                $q->where('users.name', 'like', $term)
                ->orWhere('users.email', 'like', $term)
                ->orWhere('users.employee_id', 'like', $term)
                ->orWhere('users.mobile', 'like', $term);
            });
        }

        /* filters */
        if ($request->filled('department') && $request->query('department') !== 'all') {
            $query->where('users.department_id', $request->integer('department'));
        }
        if ($request->filled('role') && $request->query('role') !== 'all') {
            $role_id = $request->integer('role');
            $query->whereHas('roles', function ($q) use ($role_id) {
                $q->where('roles.id', $role_id);
            });
        }
        if ($request->filled('status') && $request->query('status') !== 'all') {
            $query->where('users.status', $request->query('status'));
        }

        /* sorting */
        $sortMap = [
            'name'       => 'users.name',
            'email'      => 'users.email',
            'created_at' => 'users.created_at',
        ];
        $sort = $sortMap[$request->query('sort', 'name')] ?? 'users.created_at';
        $dir  = $request->query('dir') === 'desc' ? 'desc' : 'asc';
        $query->orderBy($sort, $dir);

        /* pagination */
        $perPage = min(max((int)$request->query('per_page', 25), 1), 100);

        return response()->json($query->paginate($perPage));
    }

    public function create()
    {
        $departments = Department::all();
        $managers = User::active()->where('is_department_head', 1)->get();
        $roles = Role::orderBy('name')->get();

        return Inertia::render('users/create', [
            'departments' => $departments,
            'managers' => $managers,
            'roles' => $roles,
        ]);
    }

    public function store(Request $request)
    {
        $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|email|unique:users,email',
            'mobile' => 'nullable|string|max:20',
            'password' => 'required|string|min:8',
            'employee_id' => 'nullable|string|max:50',
            'department.id' => 'nullable|exists:departments,id',
            'designation' => 'nullable|string|max:100',
            'manager.id' => 'nullable|exists:users,id',
        ]);

        $user = User::create([
            'name' => $request->input('name'),
            'email' => $request->input('email'),
            'mobile' => $request->input('mobile'),
            'password' => bcrypt($request->input('password')),
            'employee_id' => $request->input('employee_id'),
            'department_id' => $request->input('department.id'),
            'designation' => $request->input('designation'),
            'manager_id' => $request->input('manager.id'),
            'is_department_head' => !empty($request->input('is_department_head')),
            'is_team_lead' => !empty($request->input('is_team_lead')),
        ]);

        if ($request->has('role.id')) {
            $selectedRoles = Role::where('id', $request->input('role.id', -1))->get();
            $user->syncRoles($selectedRoles);
        }

        return redirect()->route('users.index')->with('success', 'User created successfully.');
    }

    public function edit($id)
    {
        $user = User::with('department', 'manager', 'roles')->findOrFail($id);
        $departments = Department::all();
        $managers = User::where('is_department_head', 1)
            ->where(function ($q) use ($user) {
                $q->where('status', 'active')->orWhere('id', $user->manager_id);
            })
            ->get();
        $roles = Role::orderBy('name')->get();

        return Inertia::render('users/edit', [
            'user' => $user,
            'departments' => $departments,
            'managers' => $managers,
            'roles' => $roles,
        ]);
    }

   public function update($id, Request $request)
    {
        // 🔹 validate general fields
        $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|email|unique:users,email,' . $id,
            'mobile' => 'nullable|string|max:20',
            'employee_id' => 'nullable|string|max:50',
            'department.id' => 'nullable|exists:departments,id',
            'designation' => 'nullable|string|max:100',
            'manager.id' => 'nullable|exists:users,id',
        ]);

        // 🔹 separate password validation only if filled
        if ($request->filled('password')) {

            $request->validate([
                'password' => 'string|min:8',
                'password_confirmed' => 'required|same:password'
            ]);
        }

        $user = User::findOrFail($id);

        // 🔹 prepare update data
        $updateData = [
            'name' => $request->input('name'),
            'email' => $request->input('email'),
            'mobile' => $request->input('mobile'),
            'employee_id' => $request->input('employee_id'),
            'department_id' => $request->input('department.id'),
            'designation' => $request->input('designation'),
            'manager_id' => $request->input('manager.id'),
            'is_department_head' => !empty($request->input('is_department_head')),
            'is_team_lead' => !empty($request->input('is_team_lead')),
        ];

        // 🔹 only update password if provided
        if ($request->filled('password')) {
            $updateData['password'] = bcrypt($request->input('password'));
        }

        $user->update($updateData);

        // 🔹 role sync if provided
        if ($request->has('role.id')) {
            $selectedRoles = Role::where('id', $request->input('role.id'))->get();
            $user->syncRoles($selectedRoles);
        }

        return redirect()->route('users.index')->with('success', 'User updated successfully.');
    }

    public function destroy($id)
    {
        $user = User::findOrFail($id);
        $user->update(['status' => 'inactive']);

        return redirect()->route('users.index')->with('success', 'User deactivated successfully.');
    }

    public function activate($id)
    {
        $user = User::findOrFail($id);
        $user->update(['status' => 'active']);

        return redirect()->route('users.index')->with('success', 'User activated successfully.');
    }

    public function fetch()
    {
        try {
            $managedIds = Auth::user()->managedPeople(true)->pluck('id')->toArray();
            $managedIds[] = Auth::id();

            $users = User::select('id', 'name')
                ->whereIn('id', $managedIds)
                ->where('skip_overview_report', false)
                ->active()
                ->orderBy('name')
            ->get();
            return response()->json(['success' => true ,'data' => $users], 200);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Failed to fetch users'], 500);
        }
    }

    public function loginAs(User $user, Request $request)
    {
        if (! $request->user()->can('login_as')) {
            abort(403, 'You do not have permission to impersonate users.');
        }

        if ($request->user()->id === $user->id) {
             return redirect()->back()->with('error', 'You cannot log in as yourself.');
        }

        $request->session()->put('original_user_id', $request->user()->id);

        Auth::login($user);

        return redirect()->route('dashboard')->with('success', "You are now logged in as {$user->name}.");
    }

    public function getConfirmClientSupportView()
    {
        $user = Auth::user();

        if($user?->agree_client_support == 1) {
            return redirect()->route('dashboard');
        }
        return Inertia::render('users/ConfirmClientSupport', [
            'agreeClientSupport' => $user?->agree_client_support == 1
        ]);
    }


    public function postClientSupportConfirmation(Request $request)
    {
        $request->validate([
            'confirmClientSupport' => 'accepted',
        ]);

        $user = Auth::user();
        $user->agree_client_support = 1;
        $user->save();

        return redirect()->route('dashboard')
            ->with('success', 'Thank you for confirming client support!');
    }

}
