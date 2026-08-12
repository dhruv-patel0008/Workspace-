<?php

namespace Database\Seeders;

use App\Models\Client;
use App\Models\Department;
use App\Models\User;
// use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;

class DatabaseSeeder extends Seeder
{
    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        // create default user
        $user = new User();
        $user->name = 'Jay';
        $user->email = 'jay@brainbean.in';
        $user->password = Hash::make('jay@bbtl');
        $user->save();

        $role = Role::create(['name' => 'Admin']);
        $permission = Permission::findOrCreate('is_admin', 'web');

        $servicePermissions = [
            'services.view',
            'services.create',
            'services.edit',
            'services.delete',
            'services.bypass_code',
        ];
        $allPermissions = [$permission];
        foreach ($servicePermissions as $perm) {
            $allPermissions[] = Permission::findOrCreate($perm, 'web');
        }

        $role->syncPermissions($allPermissions);
        $user->syncRoles($role);

        // create default departments
        $departments = [
            ['name' => 'Software Development', 'description' => '', 'created_by' => $user->id],
            ['name' => 'Website Development', 'description' => '', 'created_by' => $user->id],
            ['name' => 'Graphics', 'description' => '', 'created_by' => $user->id],
            ['name' => 'Social Media', 'description' => '', 'created_by' => $user->id],
            ['name' => 'Product Management', 'description' => '', 'created_by' => $user->id],
            ['name' => 'Project Management', 'description' => '', 'created_by' => $user->id],
            ['name' => 'HR', 'description' => '', 'created_by' => $user->id],
            ['name' => 'Management', 'description' => '', 'created_by' => $user->id],
        ];
        Department::insert($departments);

        // create default client
        $client = new Client();
        $client->name = 'Brainbean Technolabs';
        $client->status = 'active';
        $client->service_type = 'recurring';
        $client->email = 'one@brainbean.in';
        $client->mobile = '1234567890';
        $client->accent_color = '#10B981';
        $client->onboarding_date = '2025-01-01';
        $client->created_by = $user->id;
        $client->save();

        $client->client_contacts()->create([
            'name' => 'Dhruvik Patel',
            'email' => 'info@brainbean.in',
            'mobile' => '1234567890',
        ]);
    }
}
