<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('tasks', function (Blueprint $table) {
            if (!Schema::hasColumn('tasks', 'is_flagged')) {
                $table->boolean('is_flagged')->default(false)->index()->after('status');
            }
            if (!Schema::hasColumn('tasks', 'flagged_by')) {
                $table->unsignedBigInteger('flagged_by')->nullable()->after('is_flagged');
                $table->foreign('flagged_by', 'tasks_flagged_by_foreign')
                      ->references('id')
                      ->on('users')
                      ->onDelete('set null');
            }
            if (!Schema::hasColumn('tasks', 'flagged_at')) {
                $table->timestamp('flagged_at')->nullable()->after('flagged_by');
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('tasks', function (Blueprint $table) {
            if (Schema::hasColumn('tasks', 'flagged_by')) {
                $table->dropForeign('tasks_flagged_by_foreign');
                $table->dropColumn('flagged_by');
            }
            if (Schema::hasColumn('tasks', 'flagged_at')) {
                $table->dropColumn('flagged_at');
            }
            if (Schema::hasColumn('tasks', 'is_flagged')) {
                $table->dropColumn('is_flagged');
            }
        });
    }
};
