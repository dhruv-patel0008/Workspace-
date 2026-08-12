<?php

namespace App\Http\Controllers;

use App\Imports\UsersImport;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Facades\Artisan;
use Maatwebsite\Excel\Facades\Excel;

class ScriptController extends Controller
{
    public function handleUsersImport(){
        // ini_set('max_execution_time', 300); // 300 seconds = 5 minutes

        // $path = public_path('users_import.xlsx');

        // if (! file_exists($path)) {
        //     return "File not found";
        // }

        // // try {
        //     Excel::import(new UsersImport(), $path);
        //     return 'Import finished successfully.';
        // // } catch (\Throwable $e) {
        // //     return "Something went wrong";
        // // }
    }

    public function handleOnBoardingMails(){
        // $users = User::whereIn('department_id',[-1])->get();
        // dd($users);
        // foreach($users as $user){
        //     Password::sendResetLink([
        //         'email' => $user->email
        //     ]);
        // }
    }

    public function approvePendingReviews(){
        // $tasks = Task::where('status','in_review')
        //     ->whereDate('created_at', '!=', now()->toDateString())
        // ->get();

        // dd(count($tasks));

        // // update all tasks
        // foreach($tasks as $task){
        //     $task->status = 'completed';
        //     $task->completed_at = now();
        //     $task->approved_by = Auth::id();
        //     $task->approved_at = now();
        //     $task->qa_status = 'approved';
        //     $task->save();
        // }
    }

    public function runStorageLink()
    {
        // Quick guard to avoid duplicate links
        if (file_exists(public_path('storage')) || is_link(public_path('storage'))) {
            return 'Storage link already exists.';
        }

        try {
            Artisan::call('storage:link');
            $output = trim(Artisan::output());
            return $output !== '' ? $output : 'Storage link created successfully.';
        } catch (\Throwable $e) {
            return response('Failed to create storage link: ' . $e->getMessage(), 500);
        }
    }
}
