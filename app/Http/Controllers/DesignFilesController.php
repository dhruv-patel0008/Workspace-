<?php

namespace App\Http\Controllers;

use App\Mail\DesignFilesMail;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Artisan;

class DesignFilesController extends Controller
{
    /** Manually send the department feedback survey design to a given email. */
    public function runDesignSend(Request $request)
    {
        $email = $request->query('email');
        $dept = $request->query('dept', 'website');

        if (!$email) {
            return 'Missing email parameter.';
        }

        $departments = $dept === 'all'
            ? array_keys(DesignFilesMail::DEPARTMENTS)
            : [$dept];

        $output = '';

        foreach ($departments as $d) {
            if (!array_key_exists($d, DesignFilesMail::DEPARTMENTS)) {
                $output .= "Invalid department: {$d}\n";
                continue;
            }

            Artisan::call('design:send', ['recipient' => $email, '--dept' => $d]);
            $output .= Artisan::output();
        }

        return response($output)->header('Content-Type', 'text/plain');
    }

    /** Manually trigger the completed-task feedback survey cron job. */
    public function runFeedbackCron(Request $request)
    {
        $period = $request->query('period', 'previous');

        if (!in_array($period, ['previous', 'current'], true)) {
            return response("Invalid period. Use 'previous' or 'current'.")->header('Content-Type', 'text/plain');
        }

        $params = ['--period' => $period];

        if ($request->boolean('dry_run')) {
            $params['--dry-run'] = true;
        }

        Artisan::call('feedback:send-completed-task-emails', $params);

        return response(Artisan::output())->header('Content-Type', 'text/plain');
    }
}
