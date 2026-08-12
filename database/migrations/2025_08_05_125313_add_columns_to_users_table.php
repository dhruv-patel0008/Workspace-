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
        Schema::table('users', function (Blueprint $table) {
            $table->string('mobile')->nullable()->after('email');
            $table->string('employee_id')->nullable()->after('mobile');
            $table->unsignedBigInteger('department_id')->nullable()->after('employee_id');
            $table->string('designation')->nullable()->after('department_id');
            $table->unsignedBigInteger('manager_id')->nullable()->after('designation');
            $table->boolean('is_department_head')->default(false)->after('manager_id');
            $table->decimal('hourly_rate', 8, 2)->nullable()->after('is_department_head');
            $table->time('shift_start_time')->nullable()->after('hourly_rate');
            $table->time('shift_end_time')->nullable()->after('shift_start_time');
            $table->softDeletes();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn([
                'mobile',
                'employee_id',
                'department_id',
                'designation',
                'manager_id',
                'is_department_head',
                'hourly_rate',
                'shift_start_time',
                'shift_end_time'
            ]);
        });
    }
};
