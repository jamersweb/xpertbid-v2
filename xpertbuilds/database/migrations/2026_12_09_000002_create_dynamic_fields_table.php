<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('dynamic_fields', function (Blueprint $table) {
            $table->id();
            $table->foreignId('category_id')->nullable()->constrained('categories')->nullOnDelete();
            $table->string('listing_type', 20)->default('all')->index(); // all | normal | auction
            $table->string('field_name', 120);
            $table->string('label', 255);
            $table->string('input_type', 40)->default('text'); // text|number|select|radio|checkbox|textarea|date|email|tel|url
            $table->json('options')->nullable();
            $table->boolean('is_required')->default(false);
            $table->unsignedInteger('sort_order')->default(0);
            $table->timestamps();

            $table->index(['category_id', 'listing_type']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('dynamic_fields');
    }
};

