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
        Schema::table('template_cron_data', function (Blueprint $table) {
            // Drop old columns that are no longer suitable for batch logging
            if (Schema::hasColumn('template_cron_data', 'template_id')) {
                $table->dropForeign(['template_id']);
                $table->dropColumn('template_id');
                $table->dropColumn('response_status');
                $table->dropColumn('response_data');
            }

            // Add new columns for batch processing and detailed logging
            // Check if columns exist before adding them (though unlikely to cause issues here)
            if (!Schema::hasColumn('template_cron_data', 'templates_log_data')) {
                // This column tracks the status and log data for every template processed in this cron run.
                $table->json('templates_log_data')->after('cronjob_id')->comment('Stores template_id, status, and task_id for all templates processed in this job.');
            }
            if (!Schema::hasColumn('template_cron_data', 'related_task_ids')) {
                // This column stores the IDs of the created tasks for easy searching/auditing.
                $table->json('related_task_ids')->nullable()->after('templates_log_data');
            }
        });

        // Add the new column to the templates table for tracking the chain
        Schema::table('templates', function (Blueprint $table) {
            if (!Schema::hasColumn('templates', 'last_cronjob_id')) {
                $table->unsignedBigInteger('last_cronjob_id')->nullable()->after('last_task_created_at');
                $table->foreign('last_cronjob_id')->references('id')->on('template_cron_data')->onDelete('set null');
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('templates', function (Blueprint $table) {
            if (Schema::hasColumn('templates', 'last_cronjob_id')) {
                $table->dropForeign(['last_cronjob_id']);
                $table->dropColumn('last_cronjob_id');
            }
        });

        Schema::table('template_cron_data', function (Blueprint $table) {
            if (Schema::hasColumn('template_cron_data', 'templates_log_data')) {
                $table->dropColumn('templates_log_data');
            }
            if (Schema::hasColumn('template_cron_data', 'related_task_ids')) {
                $table->dropColumn('related_task_ids');
            }

            // Revert old columns (approximation, as actual data is lost)
            if (!Schema::hasColumn('template_cron_data', 'template_id')) {
                $table->unsignedBigInteger('template_id')->nullable();
                $table->string('response_status')->nullable();
                $table->json('response_data')->nullable();
                $table->foreign('template_id')->references('id')->on('templates')->onDelete('cascade');
            }
        });
    }
};