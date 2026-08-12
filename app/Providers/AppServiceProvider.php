<?php

namespace App\Providers;

use App\Models\Task;
use App\Observers\TaskObserver;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\ServiceProvider;
use Spatie\Permission\Exceptions\PermissionDoesNotExist;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        Task::observe(TaskObserver::class);

        Gate::before(function ($user) {
            if(!empty(env('APP_SUPERADMIN')) && env('APP_SUPERADMIN') == $user->id){
                return true;
            }

            try {
                return $user->hasPermissionTo('is_admin') ? true : null;
            } catch (PermissionDoesNotExist $e) {
                return null;
            }
        });
    }
}
