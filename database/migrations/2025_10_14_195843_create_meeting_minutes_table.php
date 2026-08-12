<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('meeting_minutes', function (Blueprint $table) {
            $table->id();

            /* business fields from UI */
            $table->unsignedBigInteger('client_id');
            $table->date('meeting_date');
            $table->time('meeting_time');        // 24-hour HH:MM
            $table->text('notes')->nullable();
            $table->text('raw_minutes');
            $table->longText('professional_mom');

            /* audit / soft-delete */
            $table->unsignedBigInteger('created_by');
            $table->unsignedBigInteger('updated_by')->nullable();
            $table->timestamps();
            $table->softDeletes();

            /* FK constraints */
            $table->foreign('client_id')
                  ->references('id')->on('clients')
                  ->onDelete('restrict')->onUpdate('cascade');

            $table->foreign('created_by')
                  ->references('id')->on('users')
                  ->onDelete('restrict')->onUpdate('cascade');

            $table->foreign('updated_by')
                  ->references('id')->on('users')
                  ->onDelete('set null')->onUpdate('cascade');

            /* indexes */
            $table->index('client_id');
            $table->index('deleted_at');
            $table->index('created_at');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('meeting_minutes');
    }
};
