<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;
use Inertia\Inertia;
use Inertia\Response;
use Spatie\Permission\Models\Role;

class UserController extends Controller
{
    public function index(Request $request): Response
    {
        $search = trim((string) $request->input('search', ''));
        $role = trim((string) $request->input('role', ''));
        $verified = trim((string) $request->input('verified', ''));

        $users = User::query()
            ->when($search !== '', function ($query) use ($search) {
                $query->where(function ($q) use ($search) {
                    $q->where('name', 'like', "%{$search}%")
                        ->orWhere('email', 'like', "%{$search}%")
                        ->orWhere('phone', 'like', "%{$search}%")
                        ->orWhere('xpertbid_user_id', $search);
                });
            })
            ->when($role !== '', fn ($q) => $q->where('role', $role))
            ->when($verified === '1', fn ($q) => $q->where('is_verified', true))
            ->when($verified === '0', fn ($q) => $q->where('is_verified', false))
            ->latest()
            ->paginate(15)
            ->withQueryString();

        $roles = Role::query()->orderBy('name')->pluck('name')->values()->all();

        return Inertia::render('Admin/Users/Index', [
            'users' => $users,
            'roles' => $roles,
            'filters' => [
                'search' => $search,
                'role' => $role,
                'verified' => $verified,
            ],
        ]);
    }

    public function show(User $user): Response
    {
        $user->load('roles:id,name', 'permissions:id,name');
        $roles = Role::query()->orderBy('name')->pluck('name')->values()->all();

        return Inertia::render('Admin/Users/Show', [
            'user' => $user,
            'roles' => $roles,
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['nullable', 'string', 'lowercase', 'email', 'max:255', 'unique:users,email', 'required_without:phone'],
            'phone' => ['nullable', 'string', 'max:30', 'unique:users,phone', 'required_without:email'],
            'password' => ['required', Password::defaults()],
            'role' => ['required', 'string', 'exists:roles,name'],
            'is_verified' => ['boolean'],
            'is_corporate_verified' => ['boolean'],
        ]);

        $user = User::create([
            'name' => $validated['name'],
            'email' => $validated['email'] ?: null,
            'phone' => $validated['phone'] ? preg_replace('/\s+/', '', $validated['phone']) : null,
            'password' => Hash::make($validated['password']),
            'role' => $validated['role'],
            'is_verified' => (bool) ($validated['is_verified'] ?? false),
            'is_corporate_verified' => (bool) ($validated['is_corporate_verified'] ?? false),
            'email_verified_at' => ! empty($validated['is_verified']) && ! empty($validated['email']) ? now() : null,
        ]);

        $user->syncRoles([$validated['role']]);

        return back()->with('success', 'User created successfully.');
    }

    public function update(Request $request, User $user): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['nullable', 'string', 'lowercase', 'email', 'max:255', Rule::unique('users', 'email')->ignore($user->id), 'required_without:phone'],
            'phone' => ['nullable', 'string', 'max:30', Rule::unique('users', 'phone')->ignore($user->id), 'required_without:email'],
            'password' => ['nullable', Password::defaults()],
            'role' => ['required', 'string', 'exists:roles,name'],
            'is_verified' => ['boolean'],
            'is_corporate_verified' => ['boolean'],
        ]);

        $updateData = [
            'name' => $validated['name'],
            'email' => $validated['email'] ?: null,
            'phone' => $validated['phone'] ? preg_replace('/\s+/', '', $validated['phone']) : null,
            'role' => $validated['role'],
            'is_verified' => (bool) ($validated['is_verified'] ?? false),
            'is_corporate_verified' => (bool) ($validated['is_corporate_verified'] ?? false),
        ];

        if (! empty($validated['password'])) {
            $updateData['password'] = Hash::make($validated['password']);
        }

        if (! empty($validated['is_verified']) && ! $user->email_verified_at && ! empty($validated['email'])) {
            $updateData['email_verified_at'] = now();
        }

        $user->update($updateData);
        $user->syncRoles([$validated['role']]);

        return back()->with('success', 'User updated successfully.');
    }

    public function destroy(Request $request, User $user): RedirectResponse
    {
        if ((int) $request->user()->id === (int) $user->id) {
            return back()->with('error', 'You cannot delete your own account.');
        }

        $user->delete();

        return redirect()->route('admin.users.index')->with('success', 'User deleted successfully.');
    }
}

