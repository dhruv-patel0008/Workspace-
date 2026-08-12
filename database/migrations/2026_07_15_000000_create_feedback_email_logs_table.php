<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('feedback_email_logs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('client_id')->constrained()->cascadeOnDelete();
            $table->string('period', 7); // e.g. "2026-07"
            $table->string('department_key', 30); // DesignFilesMail::DEPARTMENTS key
            $table->foreignId('task_id')->nullable()->constrained()->nullOnDelete();
            $table->string('email')->nullable();
            $table->timestamp('sent_at')->nullable();
            $table->timestamps();

            $table->unique(['client_id', 'period']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('feedback_email_logs');
    }
};
