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
        Schema::create('template_cron_data', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('cronjob_id');
            $table->unsignedBigInteger('template_id');
            $table->string('response_status')->nullable();
            $table->json('response_data')->nullable();
            $table->timestamps();

            // Foreign keys (optional)
            $table->foreign('template_id')->references('id')->on('templates')->onDelete('cascade');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('template_cron_data');
    }
};