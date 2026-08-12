<?php

namespace App\Console\Commands;

use App\Models\Client;
use Illuminate\Console\Command;
use Illuminate\Support\Carbon;

class MarkInactiveClients extends Command
{
    /**
     * The name and signature of the console command.
     */
    protected $signature = 'clients:mark-inactive';

    /**
     * The console command description.
     */
    protected $description = 'Mark one-time service clients as inactive if they have had no task activity in the last 10 days.';

    /**
     * Execute the console command.
     */
    public function handle(): int
    {
        $this->info('Marking inactive clients...');
        $threshold = Carbon::now()->subDays(10);

        $updated = 0;

        Client::where('service_type', 'one_time')
            ->where('status', 'active')
            ->whereDoesntHave('tasks', function ($query) use ($threshold) {
                $query->where('updated_at', '>=', $threshold);
            })
            ->chunkById(100, function ($clients) use (&$updated) {
                foreach ($clients as $client) {
                    $client->status = 'inactive';
                    $client->save();
                    $updated++;
                }
            });

        $this->info("Marked {$updated} client(s) as inactive.");

        return Command::SUCCESS;
    }
}