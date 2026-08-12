<?php

namespace App\Console\Commands;

use App\Models\Task;
use Illuminate\Console\Command;

class ResetInProgressTasks extends Command
{
    /**
     * The name and signature of the console command.
     */
    protected $signature = 'tasks:reset-in-progress';

    /**
     * The console command description.
     */
    protected $description = 'Move all in-progress tasks back to assigned (runs daily at 00:00 UTC).';

    /**
     * Execute the console command.
     */
    public function handle(): int
    {
        $updated = 0;

        Task::where('status', 'in_progress')
            ->orderBy('id')
            ->chunkById(200, function ($tasks) use (&$updated) {
                foreach ($tasks as $task) {
                    $task->status = 'assigned';
                    $task->save(); // triggers TaskObserver for audit logging
                    $updated++;
                }
            });

        $this->info("Reset {$updated} task(s) to assigned.");

        return Command::SUCCESS;
    }
}
