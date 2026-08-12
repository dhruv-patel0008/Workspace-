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
        Schema::create('clients', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->enum('status', ['active', 'inactive'])->default('active');
            $table->enum('service_type',['recurring', 'one_time']);
            $table->string('services')->nullable();
            $table->string('email');
            $table->string('mobile')->nullable();
            $table->string('accent_color')->nullable();
            $table->string('logo')->nullable();
            $table->date('onboarding_date')->nullable();
            $table->bigInteger('team_id')->nullable();
            $table->bigInteger('support_person1_id')->nullable();
            $table->bigInteger('support_person2_id')->nullable();
            $table->bigInteger('created_by');
            $table->timestamps();
            $table->softDeletes();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('clients');
    }
};
