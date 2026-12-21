<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('listings', function (Blueprint $table) {
            if (! Schema::hasColumn('listings', 'winning_bid_amount')) {
                $table->decimal('winning_bid_amount', 15, 2)->nullable()->after('winner_id');
            }
            if (! Schema::hasColumn('listings', 'views')) {
                $table->unsignedBigInteger('views')->default(0)->after('robots');
            }
        });

        Schema::create('bids', function (Blueprint $table) {
            $table->id();
            $table->foreignId('listing_id')->constrained('listings')->cascadeOnDelete();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->decimal('bid_amount', 15, 2);
            $table->string('currency', 10)->default('PKR');
            $table->string('bid_source', 30)->default('web');
            $table->timestamps();
            $table->softDeletes();

            $table->index(['listing_id', 'bid_amount']);
            $table->index(['user_id', 'listing_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('bids');

        Schema::table('listings', function (Blueprint $table) {
            $cols = array_filter(['winning_bid_amount', 'views'], fn ($c) => Schema::hasColumn('listings', $c));
            if (! empty($cols)) {
                $table->dropColumn($cols);
            }
        });
    }
};

