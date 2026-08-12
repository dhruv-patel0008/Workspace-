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
        Schema::create('keka_cron_job_details', function (Blueprint $table) {
            $table->id();
            $table->timestamp('run_at');
            $table->string('status');
            $table->integer('records_processed')->default(0);
            $table->integer('tasks_auto_stopped')->default(0);
            $table->json('raw_response')->nullable();
            $table->text('error_message')->nullable();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('keka_cron_job_details');
    }
};