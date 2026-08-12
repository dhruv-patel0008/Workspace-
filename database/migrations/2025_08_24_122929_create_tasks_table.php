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
        Schema::create('tasks', function (Blueprint $table) {
            $table->id();

            $table->unsignedBigInteger('client_id')->nullable();
            $table->string('title');
            $table->text('description')->nullable();

            $table->unsignedBigInteger('type_id'); // -> task_types.id

            $table->string('status');
            $table->string('priority');

            $table->unsignedBigInteger('assignee_id')->nullable();

            // scheduling
            $table->dateTime('start_date')->nullable();
            $table->dateTime('due_date')->nullable();
            $table->dateTime('completed_at')->nullable();

            // estimates & tracking
            $table->decimal('estimated_hours', 7, 2)->nullable();
            $table->decimal('time_spent_hours', 10, 2)->default(0);

            // approvals
            $table->unsignedBigInteger('approved_by')->nullable();
            $table->dateTime('approved_at')->nullable();

            // recurrence --unused
            $table->boolean('is_recurring')->default(false);
            $table->text('rrule')->nullable();
            $table->dateTime('recur_until')->nullable();

            // counter (used when task_types.is_counter = true)
            $table->integer('current_count')->nullable();
            $table->integer('target_count')->nullable();

            // QA (used when task_types.require_qa = true)
            $table->unsignedBigInteger('qa_review_by')->nullable();
            $table->string('qa_status')->nullable();
            $table->dateTime('qa_reviewed_on')->nullable();

            // grouping / dependencies (lean)
            $table->unsignedBigInteger('parent_task_id')->nullable();
            $table->unsignedBigInteger('depends_on_task_id')->nullable();
            $table->text('blocker_text')->nullable();

            // tags (MySQL: use JSON)
            $table->text('tags')->nullable();

            // client comms
            $table->boolean('send_client_email')->default(false);

            // audit
            $table->unsignedBigInteger('created_by');
            $table->timestamps();     // created_at, updated_at (TIMESTAMP)
            $table->softDeletes();    // deleted_at (TIMESTAMP NULL)

            // FKs
            $table->foreign('client_id')->references('id')->on('clients')->onDelete('set null');
            $table->foreign('type_id')->references('id')->on('task_types')->onDelete('restrict');
            $table->foreign('parent_task_id')->references('id')->on('tasks')->onDelete('cascade');
            $table->foreign('depends_on_task_id')->references('id')->on('tasks')->onDelete('set null');
            $table->foreign('created_by')->references('id')->on('users')->onDelete('restrict');

            // indexes
            $table->index('status');
            $table->index('assignee_id');
            $table->index('due_date');
            $table->index('client_id');
            $table->index('parent_task_id');
            $table->index('depends_on_task_id');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('tasks');
    }
};
