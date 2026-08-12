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
        Schema::create('keka_daily_attendances', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('user_id');
            $table->string('keka_employee_number')->index();
            $table->date('attendance_date');

            // Shift Details
            $table->dateTime('shift_start_time')->nullable();
            $table->dateTime('shift_end_time')->nullable();
            $table->decimal('shift_duration', 8, 2)->default(0);

            // Hours Calculation
            $table->decimal('gross_hours', 8, 2)->default(0);
            $table->decimal('effective_hours', 8, 2)->default(0);
            $table->decimal('break_duration', 8, 2)->default(0);
            $table->decimal('overtime_effective_duration', 8, 2)->default(0);
            $table->decimal('overtime_gross_duration', 8, 2)->default(0);

            // Punch Details
            $table->dateTime('first_in_time')->nullable();
            $table->dateTime('last_out_time')->nullable();

            // Raw Keka ID for reference
            $table->string('keka_attendance_id')->nullable();

            $table->timestamps();

            // Unique Constraint: One record per user per day
            $table->unique(['user_id', 'attendance_date']);

            $table->foreign('user_id')->references('id')->on('users')->onDelete('cascade');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('keka_daily_attendances');
    }
};
