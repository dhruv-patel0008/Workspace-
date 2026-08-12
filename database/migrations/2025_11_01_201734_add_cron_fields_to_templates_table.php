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
        Schema::table('templates', function (Blueprint $table) {
            $table->timestamp('last_task_created_at')->nullable()->after('updated_at');
            $table->unsignedBigInteger('last_cronjob_id')->nullable()->after('last_task_created_at');
        });
    }

    public function down(): void
    {
        Schema::table('templates', function (Blueprint $table) {
            $table->dropColumn(['last_task_created_at', 'last_cronjob_id']);
        });
    }
};
