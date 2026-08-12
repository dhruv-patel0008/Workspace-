<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up()
    {
        Schema::table('keka_daily_attendances', function (Blueprint $table) {
            $table->boolean('idle_alert_sent')->default(false)->after('keka_attendance_id');
        });
    }

    public function down()
    {
        Schema::table('keka_daily_attendances', function (Blueprint $table) {
            $table->dropColumn('idle_alert_sent');
        });
    }
};