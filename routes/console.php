<?php

use Illuminate\Foundation\Inspiring;
use Illuminate\Foundation\Console\ClosureCommand;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;
use Illuminate\Support\Facades\Log;


Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

Schedule::command('report:daily-checklist')->dailyAt('15:30')->timezone('Asia/Kolkata');
Schedule::command('erp:check-activity')->everyFifteenMinutes()->timezone('Asia/Kolkata');
Schedule::command('clients:mark-inactive')->dailyAt('01:00')->timezone('Asia/Kolkata');

// Completed-task feedback survey emails. FEEDBACK_EMAIL_SCHEDULE picks when this runs:
// "month_end"        -> last day of the current month, processing that same month (--period=current)
// "next_month_start" -> first week of the following month, processing the month that just ended (--period=previous)
// Only one should be enabled at a time to avoid sending duplicate emails for the same month.
if (env('FEEDBACK_EMAIL_SCHEDULE', 'month_end') === 'next_month_start') {
    Schedule::command('feedback:send-completed-task-emails --period=previous')->monthlyOn(3, '09:00')->timezone('Asia/Kolkata');
} else {
    Schedule::command('feedback:send-completed-task-emails --period=current')->lastDayOfMonth('18:00')->timezone('Asia/Kolkata');
}