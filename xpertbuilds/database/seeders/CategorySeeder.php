<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;

class CategorySeeder extends Seeder
{
    public function run(): void
    {
        $path = database_path('seeders/data/xpertbuilds_categories.json');
        if (! File::exists($path)) {
            return;
        }

        $rows = json_decode(File::get($path), true);
        if (! is_array($rows)) {
            return;
        }

        $now = now();
        foreach ($rows as $row) {
            DB::table('categories')->updateOrInsert(
                ['id' => $row['id']],
                [
                    'name' => $row['name'],
                    'slug' => $row['slug'],
                    'image' => $row['image'] ?? null,
                    'icon' => $row['icon'] ?? null,
                    'meta_title' => $row['meta_title'] ?? null,
                    'meta_description' => $row['meta_description'] ?? null,
                    'seo_content' => $row['seo_content'] ?? null,
                    'seo_short_content' => $row['seo_short_content'] ?? null,
                    'schema_markup' => $row['schema_markup'] ?? null,
                    'parent_id' => $row['parent_id'] ?? null,
                    'sub_category_id' => $row['sub_category_id'] ?? null,
                    'created_at' => $now,
                    'updated_at' => $now,
                    'deleted_at' => null,
                ]
            );
        }
    }
}

