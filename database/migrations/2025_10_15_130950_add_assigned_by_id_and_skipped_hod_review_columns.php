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
        // Add assigned_by_id column to tasks table
        Schema::table('tasks', function (Blueprint $table) {
            if (!Schema::hasColumn('tasks', 'assigned_by_id')) {
                $table->unsignedBigInteger('assigned_by_id')->nullable()->after('assignee_id');
                $table->index('assigned_by_id', 'tasks_assigned_by_id_index');
                $table->foreign('assigned_by_id', 'tasks_assigned_by_id_foreign')
                      ->references('id')
                      ->on('users')
                      ->onDelete('set null');
            }
        });

        // Add skipped_hod_review column to task_types table
        Schema::table('task_types', function (Blueprint $table) {
            if (!Schema::hasColumn('task_types', 'skipped_hod_review')) {
                $table->tinyInteger('skipped_hod_review')->default(0)->after('type_id');
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('tasks', function (Blueprint $table) {
            if (Schema::hasColumn('tasks', 'assigned_by_id')) {
                $table->dropForeign('tasks_assigned_by_id_foreign');
                $table->dropIndex('tasks_assigned_by_id_index');
                $table->dropColumn('assigned_by_id');
            }
        });

        Schema::table('task_types', function (Blueprint $table) {
            if (Schema::hasColumn('task_types', 'skipped_hod_review')) {
                $table->dropColumn('skipped_hod_review');
            }
        });
    }
};