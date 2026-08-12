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
        Schema::create('task_reworks', function (Blueprint $table) {
            $table->id();

            $table->unsignedBigInteger('task_id');
            $table->string('reason');
            $table->text('details')->nullable();

            $table->unsignedBigInteger('created_by');
            $table->unsignedBigInteger('assignee_id')->nullable();
            $table->dateTime('due_date')->nullable();

            $table->timestamps(); // created_at, updated_at

            // Foreign keys
            $table->foreign('task_id')
                  ->references('id')->on('tasks')
                  ->onDelete('cascade');

            $table->foreign('created_by')
                  ->references('id')->on('users')
                  ->onDelete('restrict');

            $table->foreign('assignee_id')
                  ->references('id')->on('users')
                  ->onDelete('set null');

            // Useful indexes
            $table->index(['task_id', 'created_at']);
            $table->index('assignee_id');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('task_reworks');
    }
};
