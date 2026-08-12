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
        Schema::create('task_feedbacks', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('task_id');
            $table->unsignedBigInteger('from_user_id')->nullable();
            $table->unsignedBigInteger('from_client_contact_id')->nullable();

            // 1..5 in app validation (MySQL has no CHECK by default)
            $table->tinyInteger('rating')->unsigned()->nullable();
            $table->text('comment')->nullable();

            $table->timestamps(); // created_at, updated_at

            // Foreign keys
            $table->foreign('task_id')
                  ->references('id')->on('tasks')
                  ->onDelete('cascade');

            $table->foreign('from_user_id')
                  ->references('id')->on('users')
                  ->onDelete('set null');

            // Indexes for quick lookups
            $table->index('task_id');
            $table->index('from_user_id');
            $table->index('from_client_contact_id');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('task_feedbacks');
    }
};
