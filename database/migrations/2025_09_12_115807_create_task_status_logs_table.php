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
        Schema::create('task_status_logs', function (Blueprint $table) {
            $table->id();

            // link to task
            $table->unsignedBigInteger('task_id');
            $table->foreign('task_id')
                ->references('id')->on('tasks')
                ->onDelete('cascade');

            // status change
            $table->string('old_status')->nullable();
            $table->string('new_status')->nullable();

            // count change
            $table->integer('old_count')->nullable();
            $table->integer('new_count')->nullable();

            // snapshot of target count at the time of change
            $table->integer('target_count')->nullable();

            // who made the change (required)
            $table->unsignedBigInteger('changed_by')->nullable();
            $table->foreign('changed_by')
                ->references('id')->on('users')
                ->onDelete('set null');

            // when it happened
            $table->timestamps();

            // indexes
            $table->index(['task_id', 'created_at']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('task_status_logs');
    }
};
