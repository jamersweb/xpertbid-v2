<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Category;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class CategoryController extends Controller
{
    protected function formCategories()
    {
        return Category::with('subCategories.childCategories')
            ->whereNull('parent_id')
            ->whereNull('sub_category_id')
            ->orderBy('name')
            ->get();
    }

    protected function storeCategoryUpload(Request $request, string $field, string $directory = 'assets/images/category_images'): ?string
    {
        if (! $request->hasFile($field)) {
            return null;
        }

        $file = $request->file($field);
        $extension = strtolower($file->getClientOriginalExtension());
        $filename = time().'_'.uniqid().'.'.$extension;

        if (! is_dir(public_path($directory))) {
            mkdir(public_path($directory), 0755, true);
        }

        $file->move(public_path($directory), $filename);

        return '/'.trim($directory, '/').'/'.$filename;
    }

    protected function validateUploadExtension(Request $request, string $field, array $allowedExtensions): void
    {
        if (! $request->hasFile($field)) {
            return;
        }

        $extension = strtolower($request->file($field)->getClientOriginalExtension());
        if (! in_array($extension, $allowedExtensions, true)) {
            throw ValidationException::withMessages([
                $field => 'The '.str_replace('_', ' ', $field).' must be a file of type: '.implode(', ', $allowedExtensions).'.',
            ]);
        }
    }

    public function index(Request $request): Response
    {
        $search = trim((string) $request->input('search', ''));

        if ($search !== '') {
            $categories = Category::query()
                ->where('name', 'like', "%{$search}%")
                ->orWhere('slug', 'like', "%{$search}%")
                ->orderBy('name')
                ->limit(50)
                ->get();
        } else {
            $categories = $this->formCategories();
        }

        return Inertia::render('Admin/Categories/Index', [
            'categories' => $categories,
            'filters' => ['search' => $search],
        ]);
    }

    public function create(): Response
    {
        return Inertia::render('Admin/Categories/Form', [
            'category' => null,
            'categories' => $this->formCategories(),
            'mode' => 'create',
        ]);
    }

    public function edit(int $id): Response
    {
        $category = Category::findOrFail($id);

        return Inertia::render('Admin/Categories/Form', [
            'category' => $category,
            'categories' => $this->formCategories(),
            'mode' => 'edit',
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $request->merge([
            'parent_id' => $this->nullableIntId($request->input('parent_id')),
            'sub_category_id' => $this->nullableIntId($request->input('sub_category_id')),
        ]);

        $request->validate([
            'name' => 'required|string|max:255',
            'parent_id' => 'nullable|integer|exists:categories,id',
            'sub_category_id' => 'nullable|integer|exists:categories,id',
            'image' => 'nullable|image|mimes:jpeg,png,jpg,gif,webp|max:2048',
            'icon' => 'nullable|file|max:2048',
            'meta_title' => 'nullable|string|max:255',
            'meta_description' => 'nullable|string',
            'canonical_url' => 'nullable|string|max:500',
            'seo_content' => 'nullable|string',
            'seo_short_content' => 'nullable|string',
            'schema_markup' => 'nullable|string',
            'slug' => [
                'nullable',
                'string',
                'max:255',
                Rule::unique('categories', 'slug')->whereNull('deleted_at'),
            ],
        ]);

        $this->validateUploadExtension($request, 'icon', ['jpeg', 'jpg', 'png', 'svg', 'webp']);

        $imagePath = $this->storeCategoryUpload($request, 'image');
        $iconPath = $this->storeCategoryUpload($request, 'icon');

        Category::create([
            'name' => (string) $request->name,
            'parent_id' => $this->nullableIntId($request->parent_id),
            'sub_category_id' => $this->nullableIntId($request->sub_category_id),
            'image' => $imagePath,
            'icon' => $iconPath,
            'meta_title' => $request->meta_title,
            'meta_description' => $request->meta_description,
            'canonical_url' => $request->canonical_url,
            'seo_content' => $request->seo_content,
            'seo_short_content' => $request->seo_short_content,
            'schema_markup' => $request->schema_markup,
            'slug' => Str::slug((string) ($request->slug ?: $request->name)),
        ]);

        return redirect()->route('admin.categories.index')->with('success', 'Category added successfully!');
    }

    public function update(Request $request, int $id): RedirectResponse
    {
        $category = Category::findOrFail($id);

        $request->merge([
            'parent_id' => $this->nullableIntId($request->input('parent_id')),
            'sub_category_id' => $this->nullableIntId($request->input('sub_category_id')),
        ]);

        $request->validate([
            'name' => 'required|string|max:255',
            'parent_id' => 'nullable|integer|exists:categories,id',
            'sub_category_id' => 'nullable|integer|exists:categories,id',
            'image' => 'nullable|image|mimes:jpeg,png,jpg,gif,webp|max:2048',
            'icon' => 'nullable|file|max:2048',
            'meta_title' => 'nullable|string|max:255',
            'meta_description' => 'nullable|string',
            'canonical_url' => 'nullable|string|max:500',
            'seo_content' => 'nullable|string',
            'seo_short_content' => 'nullable|string',
            'schema_markup' => 'nullable|string',
            'slug' => 'nullable|string|max:255',
        ]);

        $this->validateUploadExtension($request, 'icon', ['jpeg', 'jpg', 'png', 'svg', 'webp']);

        $nextSlug = Str::slug((string) ($request->slug ?: $request->name));
        if ($nextSlug !== $category->slug) {
            $slugExists = Category::query()
                ->where('slug', $nextSlug)
                ->where('id', '!=', $category->id)
                ->whereNull('deleted_at')
                ->exists();

            if ($slugExists) {
                throw ValidationException::withMessages([
                    'slug' => 'The slug has already been taken.',
                ]);
            }
        }

        $updateData = [
            'name' => (string) $request->name,
            'parent_id' => $this->nullableIntId($request->parent_id),
            'sub_category_id' => $this->nullableIntId($request->sub_category_id),
            'meta_title' => $request->meta_title,
            'meta_description' => $request->meta_description,
            'canonical_url' => $request->canonical_url,
            'seo_content' => $request->seo_content,
            'seo_short_content' => $request->seo_short_content,
            'schema_markup' => $request->schema_markup,
            'slug' => $nextSlug,
        ];

        if ($request->hasFile('image')) {
            if ($category->image && file_exists(public_path(ltrim($category->image, '/')))) {
                @unlink(public_path(ltrim($category->image, '/')));
            }
            $updateData['image'] = $this->storeCategoryUpload($request, 'image');
        }

        if ($request->hasFile('icon')) {
            if ($category->icon && file_exists(public_path(ltrim($category->icon, '/')))) {
                @unlink(public_path(ltrim($category->icon, '/')));
            }
            $updateData['icon'] = $this->storeCategoryUpload($request, 'icon');
        }

        $category->update($updateData);

        return redirect()->route('admin.categories.index')->with('success', 'Category updated successfully!');
    }

    public function destroy(int $id): RedirectResponse
    {
        $category = Category::findOrFail($id);
        if ($category->image && file_exists(public_path(ltrim($category->image, '/')))) {
            @unlink(public_path(ltrim($category->image, '/')));
        }
        if ($category->icon && file_exists(public_path(ltrim($category->icon, '/')))) {
            @unlink(public_path(ltrim($category->icon, '/')));
        }
        $category->delete();

        return redirect()->back()->with('success', 'Category deleted successfully!');
    }

    public function getSubcategories(int $parentId): JsonResponse
    {
        $subs = Category::query()
            ->where('parent_id', $parentId)
            ->whereNull('sub_category_id')
            ->orderBy('name')
            ->get(['id', 'name', 'slug']);

        return response()->json(['subcategories' => $subs]);
    }

    public function getChildren(int $id): JsonResponse
    {
        $subs = Category::query()
            ->where('sub_category_id', $id)
            ->orderBy('name')
            ->get(['id', 'name', 'slug']);

        return response()->json(['subcategories' => $subs]);
    }

    protected function nullableIntId(mixed $value): ?int
    {
        if ($value === null || $value === '' || $value === false) {
            return null;
        }

        if (is_string($value) && ! preg_match('/^-?\d+$/', trim($value))) {
            return null;
        }

        if (! is_numeric($value)) {
            return null;
        }

        return (int) $value;
    }
}

