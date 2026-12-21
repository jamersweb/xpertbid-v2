<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->unsignedBigInteger('xpertbid_user_id')->nullable()->unique()->after('id');
            $table->string('email')->nullable()->change();
            $table->string('phone', 30)->nullable()->index()->after('email');
            $table->string('password')->nullable()->change();
            $table->string('profile_pic')->nullable()->after('password');
            $table->string('role', 50)->default('User')->after('profile_pic');
            $table->boolean('is_corporate_verified')->default(false)->after('role');
            $table->boolean('is_verified')->default(false)->after('is_corporate_verified');
            $table->string('verification_type', 50)->nullable()->after('is_verified');
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropUnique(['xpertbid_user_id']);
            $table->dropIndex(['phone']);
            $table->dropColumn([
                'xpertbid_user_id',
                'phone',
                'profile_pic',
                'role',
                'is_corporate_verified',
                'is_verified',
                'verification_type',
            ]);
        });
    }
};

