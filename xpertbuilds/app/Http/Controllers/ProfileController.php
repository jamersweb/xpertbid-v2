<?php

namespace App\Http\Controllers;

use App\Mail\AccountChangeNotificationMail;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Inertia\Inertia;

class ProfileController extends Controller
{
    public function edit(Request $request)
    {
        $user = $request->user();

        return Inertia::render('Profile/Edit', [
            'userProfile' => [
                'id' => $user->id,
                'name' => $user->name ?? '',
                'email' => $user->email ?? '',
                'phone' => $user->phone ?? '',
                'profile_pic' => $user->profile_pic,
                'address' => $user->address ?? '',
                'country' => $user->country ?? 'Pakistan',
                'state' => $user->state ?? '',
                'city' => $user->city ?? '',
                'area' => $user->area ?? '',
                'latitude' => $user->latitude,
                'longitude' => $user->longitude,
                'map_url' => $user->map_url ?? '',
            ],
        ]);
    }

    public function updateProfile(Request $request)
    {
        $user = $request->user();

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => [
                'nullable',
                'email',
                'max:255',
                Rule::unique('users', 'email')->ignore($user->id),
            ],
            'phone' => ['nullable', 'string', 'max:30'],
            'profile_pic' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:4096'],
            'remove_profile_pic' => ['nullable', 'boolean'],
        ]);

        $user->name = $validated['name'];
        if (array_key_exists('email', $validated) && $validated['email'] !== null) {
            if ($validated['email'] !== $user->email) {
                $user->email_verified_at = null;
            }
            $user->email = $validated['email'];
        }
        $user->phone = $validated['phone'] ?? $user->phone;

        if ((bool) $request->boolean('remove_profile_pic')) {
            $this->deleteOldProfilePic($user->profile_pic);
            $user->profile_pic = null;
        } elseif ($request->hasFile('profile_pic')) {
            $this->deleteOldProfilePic($user->profile_pic);
            $dir = public_path('assets/images/profile');
            if (! File::exists($dir)) {
                File::makeDirectory($dir, 0755, true);
            }
            $file = $request->file('profile_pic');
            $filename = 'user-' . $user->id . '-' . Str::random(8) . '.' . $file->getClientOriginalExtension();
            $file->move($dir, $filename);
            $user->profile_pic = '/assets/images/profile/' . $filename;
        }

        $user->save();

        if ($user->email) {
            try {
                Mail::to($user->email)->send(new AccountChangeNotificationMail($user, 'profile'));
            } catch (\Throwable $e) {
                Log::warning('AccountChangeNotificationMail failed', ['user_id' => $user->id, 'error' => $e->getMessage()]);
            }
        }

        return redirect()->back()->with('success', 'Profile updated successfully.');
    }

    public function updateAddress(Request $request)
    {
        $user = $request->user();

        $validated = $request->validate([
            'address' => ['required', 'string', 'max:500'],
            'country' => ['required', 'string', 'max:120'],
            'state' => ['nullable', 'string', 'max:120'],
            'city' => ['required', 'string', 'max:120'],
            'area' => ['nullable', 'string', 'max:120'],
            'latitude' => ['nullable', 'numeric'],
            'longitude' => ['nullable', 'numeric'],
            'map_url' => ['nullable', 'string', 'max:500'],
        ]);

        $user->fill($validated);
        $user->save();

        if ($user->email) {
            try {
                Mail::to($user->email)->send(new AccountChangeNotificationMail($user, 'address'));
            } catch (\Throwable $e) {
                Log::warning('AccountChangeNotificationMail failed', ['user_id' => $user->id, 'error' => $e->getMessage()]);
            }
        }

        return redirect()->back()->with('success', 'Address updated successfully.');
    }

    public function destroy(Request $request)
    {
        $user = $request->user();

        Auth::logout();
        $user->delete();

        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return redirect('/')->with('success', 'Your account has been deleted.');
    }

    private function deleteOldProfilePic(?string $path): void
    {
        if (! $path || str_starts_with($path, 'http://') || str_starts_with($path, 'https://')) {
            return;
        }
        $fullPath = public_path(ltrim($path, '/'));
        if (str_starts_with(str_replace('\\', '/', $fullPath), str_replace('\\', '/', public_path('assets/images/profile'))) && File::exists($fullPath)) {
            File::delete($fullPath);
        }
    }
}

