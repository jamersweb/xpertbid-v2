<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;
use Spatie\Permission\PermissionRegistrar;

class AdminRolePermissionSeeder extends Seeder
{
    public function run(): void
    {
        app()[PermissionRegistrar::class]->forgetCachedPermissions();

        $permissions = [
            'dashboard-list',
            'user-list',
            'user-create',
            'user-edit',
            'user-delete',
            'role-list',
            'role-create',
            'role-edit',
            'role-delete',
            'category-list',
            'category-create',
            'category-edit',
            'category-delete',
            'dynamic-field-list',
            'dynamic-field-create',
            'dynamic-field-edit',
            'dynamic-field-delete',
            'listing-list',
            'listing-create',
            'listing-edit',
            'listing-delete',
            'bid-list',
            'bid-create',
            'bid-edit',
            'bid-delete',
            'chat-list',
            'chat-edit',
            'chat-export',
            'buyer-request-list',
            'blog-list',
            'order-list',
        ];

        foreach ($permissions as $permission) {
            Permission::findOrCreate($permission, 'web');
        }

        $superadminRole = Role::findOrCreate('superadmin', 'web');
        $adminRole = Role::findOrCreate('admin', 'web');
        Role::findOrCreate('user', 'web');

        $superadminRole->syncPermissions($permissions);
        $adminRole->syncPermissions($permissions);

        $admin = User::updateOrCreate(
            ['email' => 'admin@xpertbuilds.com'],
            [
                'name' => 'XpertBuilds Admin',
                'password' => Hash::make('adminbuilds@#'),
                'role' => 'superadmin',
                'is_verified' => true,
                'email_verified_at' => now(),
            ]
        );

        $admin->syncRoles(['superadmin']);
    }
}

