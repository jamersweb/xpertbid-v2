<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Category;
use App\Models\DynamicField;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class DynamicFieldController extends Controller
{
    public function index(Request $request): Response
    {
        $search = trim((string) $request->input('search', ''));
        $listingType = trim((string) $request->input('listing_type', ''));
        $categoryId = $request->input('category_id');

        $fields = DynamicField::query()
            ->with('category:id,name,parent_id,sub_category_id')
            ->when($search !== '', function ($q) use ($search) {
                $q->where(function ($sub) use ($search) {
                    $sub->where('label', 'like', "%{$search}%")
                        ->orWhere('field_name', 'like', "%{$search}%");
                });
            })
            ->when($listingType !== '', fn ($q) => $q->where('listing_type', $listingType))
            ->when(! empty($categoryId), fn ($q) => $q->where('category_id', (int) $categoryId))
            ->orderBy('sort_order')
            ->orderByDesc('id')
            ->paginate(20)
            ->withQueryString();

        $categories = Category::query()
            ->orderBy('name')
            ->get(['id', 'name', 'parent_id', 'sub_category_id']);

        return Inertia::render('Admin/DynamicFields/Index', [
            'fields' => $fields,
            'categories' => $categories,
            'filters' => [
                'search' => $search,
                'listing_type' => $listingType,
                'category_id' => $categoryId ? (string) $categoryId : '',
            ],
        ]);
    }

    public function create(): Response
    {
        return Inertia::render('Admin/DynamicFields/Form', [
            'field' => null,
            'categories' => $this->categoryTree(),
            'mode' => 'create',
        ]);
    }

    public function edit(DynamicField $dynamicField): Response
    {
        return Inertia::render('Admin/DynamicFields/Form', [
            'field' => $dynamicField,
            'categories' => $this->categoryTree(),
            'mode' => 'edit',
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $this->validateField($request);
        DynamicField::create($validated);

        return redirect()->route('admin.dynamic-fields.index')->with('success', 'Dynamic field created successfully.');
    }

    public function update(Request $request, DynamicField $dynamicField): RedirectResponse
    {
        $validated = $this->validateField($request);
        $dynamicField->update($validated);

        return redirect()->route('admin.dynamic-fields.index')->with('success', 'Dynamic field updated successfully.');
    }

    public function destroy(DynamicField $dynamicField): RedirectResponse
    {
        $dynamicField->delete();

        return back()->with('success', 'Dynamic field deleted successfully.');
    }

    /**
     * @return array<string, mixed>
     */
    protected function validateField(Request $request): array
    {
        $validated = $request->validate([
            'category_id' => ['nullable', 'integer', 'exists:categories,id'],
            'listing_type' => ['required', 'in:all,normal,auction'],
            'label' => ['required', 'string', 'max:255'],
            'field_name' => ['nullable', 'string', 'max:120'],
            'input_type' => ['required', 'in:text,number,select,radio,checkbox,textarea,date,email,tel,url'],
            'options_text' => ['nullable', 'string'],
            'is_required' => ['boolean'],
            'sort_order' => ['nullable', 'integer', 'min:0'],
        ]);

        $fieldName = trim((string) ($validated['field_name'] ?? ''));
        if ($fieldName === '') {
            $fieldName = Str::snake($validated['label']);
        } else {
            $fieldName = Str::snake($fieldName);
        }

        $options = null;
        if (in_array($validated['input_type'], ['select', 'radio'], true) && ! empty($validated['options_text'])) {
            $options = array_values(array_filter(array_map(
                'trim',
                preg_split('/[\r\n,]+/', (string) $validated['options_text']) ?: []
            ), fn ($v) => $v !== ''));
        }

        return [
            'category_id' => ! empty($validated['category_id']) ? (int) $validated['category_id'] : null,
            'listing_type' => $validated['listing_type'],
            'label' => $validated['label'],
            'field_name' => $fieldName,
            'input_type' => $validated['input_type'],
            'options' => $options,
            'is_required' => (bool) ($validated['is_required'] ?? false),
            'sort_order' => (int) ($validated['sort_order'] ?? 0),
        ];
    }

    protected function categoryTree()
    {
        return Category::with('subCategories.childCategories')
            ->whereNull('parent_id')
            ->whereNull('sub_category_id')
            ->orderBy('name')
            ->get(['id', 'name', 'slug', 'parent_id', 'sub_category_id']);
    }
}

