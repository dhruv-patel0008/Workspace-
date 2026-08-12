<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('feedback_email_logs', function (Blueprint $table) {
            // Create the new unique index first
            $table->unique(
                ['client_id', 'period', 'department_key'],
                'feedback_email_logs_client_period_department_unique'
            );

            // Now drop the old one
            $table->dropUnique('feedback_email_logs_client_id_period_unique');
        });
    }

    public function down(): void
    {
        Schema::table('feedback_email_logs', function (Blueprint $table) {
            // Restore the old unique index first
            $table->unique(
                ['client_id', 'period'],
                'feedback_email_logs_client_id_period_unique'
            );

            // Remove the new one
            $table->dropUnique('feedback_email_logs_client_period_department_unique');
        });
    }
};
