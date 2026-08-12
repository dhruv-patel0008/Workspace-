<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->enum('status', ['active', 'inactive'])->default('active')->after('email');
        });

        // Previously soft-deleted users were effectively "deactivated", which also
        // caused their tasks to vanish from list views. Restore them as inactive
        // so their historical data (assignee/assigned-by) shows up again.
        DB::table('users')
            ->whereNotNull('deleted_at')
            ->update(['status' => 'inactive', 'deleted_at' => null]);
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn('status');
        });
    }
};
