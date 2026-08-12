<?php

namespace App\Http\Controllers;

use App\Utils\PermissionUtil;
use Illuminate\Http\Request;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;

class RoleController extends Controller
{
    public function index()
    {
        $roles = Role::withCount('users')->get();
        return inertia('roles/index', [
            'roles' => $roles
        ]);
    }

    public function create()
    {
        $user_permissions = PermissionUtil::geTypedPermissionsGrouped();
        return inertia('roles/create', [
            'userPermissions' => $user_permissions
        ]);
    }

    public function store(Request $request)
    {
        $request->validate([
            'name' => 'required|string|unique:roles,name',
        ]);

        $existing = Role::where('name', $request->name)->first();
        if ($existing) {
            return redirect()->back()->withErrors(['name' => 'Role name already exists.'])->withInput();
        }

        $role = Role::create(['name' => $request->name]);
        $permissions = $this->__createPermissionIfNotExists(array_column($request->permissions ?? [], 'name'));

        if ($request->has('permissions')) {
            $role->syncPermissions($permissions);
        }

        return redirect()->route('roles.index')->with('success', 'Role created successfully.');
    }

    public function edit($id)
    {
        $role = Role::with('permissions')->findOrFail($id);
        $user_permissions = PermissionUtil::geTypedPermissionsGrouped();

        return inertia('roles/edit', [
            'role' => $role,
            'userPermissions' => $user_permissions
        ]);
    }

    public function update(Request $request, $id)
    {
        $role = Role::findOrFail($id);

        $request->validate([
            'name' => 'required|string|unique:roles,name,' . $role->id,
        ]);

        $existing = Role::where('name', $request->name)->where('id', '!=', $role->id)->first();
        if ($existing) {
            return redirect()->back()->withErrors(['name' => 'Role name already exists.'])->withInput();
        }

        $role->name = $request->name;
        $role->save();

        $permissions = $this->__createPermissionIfNotExists(array_column($request->permissions ?? [], 'name'));

        if ($request->has('permissions')) {
            $role->syncPermissions($permissions);
        } else {
            $role->syncPermissions([]);
        }

        return redirect()->route('roles.index')->with('success', 'Role updated successfully.');
    }

    public function destroy($id)
    {
        $role = Role::findOrFail($id);
        $role->delete();

        return redirect()->route('roles.index')->with('success', 'Role deleted successfully.');
    }

    /**
     * Creates new permission if doesn't exist
     *
     * @param  array  $permissions
     * @return void
     */
    private function __createPermissionIfNotExists($permissions)
    {
        $existing_permissions = Permission::whereIn('name', $permissions)->get();

        $existing_permission_names = $existing_permissions->pluck('name')->toArray();
        $non_existing_permissions = array_diff($permissions, $existing_permission_names);

        if (!empty($non_existing_permissions)) {
            foreach ($non_existing_permissions as $new_permission) {
                $existing_permissions->push(
                    Permission::create([
                        'name' => $new_permission,
                        'guard_name' => 'web'
                    ])
                );
            }
        }

        return $existing_permissions;
    }
}
