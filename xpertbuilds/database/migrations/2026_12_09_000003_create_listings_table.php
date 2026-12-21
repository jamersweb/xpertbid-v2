<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('listings', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->string('list_type', 20)->default('normal')->index(); // normal | auction

            // 3-level category hierarchy
            $table->foreignId('category_id')->constrained('categories');
            $table->foreignId('sub_category_id')->nullable()->constrained('categories')->nullOnDelete();
            $table->foreignId('child_category_id')->nullable()->constrained('categories')->nullOnDelete();

            // Core details
            $table->string('title');
            $table->longText('description')->nullable();
            $table->json('images')->nullable();
            $table->json('videos')->nullable();
            $table->boolean('is_featured')->default(false)->index();
            $table->string('status', 30)->default('inactive')->index(); // draft|inactive|active|awarded|closed|cancelled

            // Location (extracted from GoogleLocationPicker)
            $table->string('address', 500)->nullable();
            $table->string('country', 120)->nullable()->index();
            $table->string('state', 120)->nullable()->index();
            $table->string('city', 120)->nullable()->index();
            $table->string('area', 255)->nullable();
            $table->decimal('latitude', 10, 7)->nullable();
            $table->decimal('longitude', 10, 7)->nullable();
            $table->string('map_url', 1000)->nullable();

            // Normal listing pricing & purchase mode (stored in PKR)
            $table->decimal('price', 15, 2)->nullable();
            $table->json('variations')->nullable();
            $table->string('discount_type', 20)->nullable(); // percent | flat
            $table->decimal('discount_value', 15, 2)->nullable();
            $table->unsignedInteger('stock')->nullable();
            $table->string('purchase_mode', 20)->nullable(); // whatsapp | checkout

            // Auction listing fields (stored in PKR)
            $table->decimal('minimum_bid', 15, 2)->nullable();
            $table->decimal('market_price', 15, 2)->nullable();
            $table->dateTime('start_at')->nullable();
            $table->dateTime('end_at')->nullable();
            $table->foreignId('winner_id')->nullable()->constrained('users')->nullOnDelete();

            // Admin-managed Dynamic Fields values
            $table->json('category_features')->nullable();

            // SEO fields
            $table->string('slug')->unique();
            $table->string('meta_title')->nullable();
            $table->text('meta_description')->nullable();
            $table->string('canonical_url', 500)->nullable();
            $table->longText('schema_markup')->nullable();
            $table->string('og_image', 500)->nullable();
            $table->string('seo_keywords', 500)->nullable();
            $table->string('robots', 60)->default('index,follow');

            $table->timestamps();
            $table->softDeletes();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('listings');
    }
};

