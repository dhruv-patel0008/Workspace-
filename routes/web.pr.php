<?php

use App\Http\Controllers\ClientController;
use App\Http\Controllers\DepartmentController;
use App\Http\Controllers\FiltersController;
use App\Http\Controllers\RoleController;
use App\Http\Controllers\ScriptController;
use App\Http\Controllers\TaskCommentController;
use App\Http\Controllers\TaskController;
use App\Http\Controllers\MoMController;
use App\Http\Controllers\ReportController;
use App\Http\Controllers\SlaPolicyController;
use App\Http\Controllers\TaskFeedbackController;
use App\Http\Controllers\TaskReworkController;
use App\Http\Controllers\TaskTypeController;
use App\Http\Controllers\TeamController;
use App\Http\Controllers\UserController;
use App\Http\Controllers\TemplateJsonController;
use App\Http\Controllers\TemplateToTaskController;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

Route::get('/', function () {
    // return Inertia::render('welcome');
    return redirect()->route('login');
})->name('home');

Route::middleware(['auth', 'verified'])->group(function () {

    Route::get('dashboard', function () {
        return Inertia::render('dashboard');
    })->name('dashboard');

    // User Routes
    Route::prefix('users')->name('users.')->group(function () {
        Route::get('/', [UserController::class, 'index'])->name('index')->middleware('permission:users.view');
        Route::get('/create', [UserController::class, 'create'])->name('create')->middleware('permission:users.create');
        Route::post('/store', [UserController::class, 'store'])->name('store')->middleware('permission:users.create');
        Route::get('/edit/{id}', [UserController::class, 'edit'])->name('edit')->middleware('permission:users.edit');
        Route::post('/update/{id}', [UserController::class, 'update'])->name('update')->middleware('permission:users.edit');
        Route::delete('/destroy/{id}', [UserController::class, 'destroy'])->name('destroy')->middleware('permission:users.delete');
    });
    Route::post('/users/{user}/login-as', [UserController::class, 'loginAs'])
        ->name('users.login_as');
    // ->middleware('can:login_as');

    // Role Routes
    Route::prefix('roles')->name('roles.')->group(function () {
        Route::get('/', [RoleController::class, 'index'])->name('index')->middleware('permission:roles.view');
        Route::get('/create', [RoleController::class, 'create'])->name('create')->middleware('permission:roles.create');
        Route::post('/store', [RoleController::class, 'store'])->name('store')->middleware('permission:roles.create');
        Route::get('/edit/{id}', [RoleController::class, 'edit'])->name('edit')->middleware('permission:roles.edit');
        Route::post('/update/{id}', [RoleController::class, 'update'])->name('update')->middleware('permission:roles.edit');
        Route::delete('/destroy/{id}', [RoleController::class, 'destroy'])->name('destroy')->middleware('permission:roles.delete');
    });

    // Team Routes
    Route::prefix('teams')->name('teams.')->group(function () {
        Route::get('/', [TeamController::class, 'index'])->name('index')->middleware('permission:teams.view');
        Route::get('/view/{id}', [TeamController::class, 'show'])->name('show')->middleware('permission:teams.view');
        Route::get('/create', [TeamController::class, 'create'])->name('create')->middleware('permission:teams.create');
        Route::post('/store', [TeamController::class, 'store'])->name('store')->middleware('permission:teams.create');
        Route::get('/edit/{id}', [TeamController::class, 'edit'])->name('edit')->middleware('permission:teams.edit');
        Route::post('/update/{id}', [TeamController::class, 'update'])->name('update')->middleware('permission:teams.edit');
        // Route::delete('/destroy/{id}', [ClientController::class, 'destroy'])->name('destroy');
    });

    // Department Routes
    Route::prefix('departments')->name('departments.')->group(function () {
        Route::get('/', [DepartmentController::class, 'index'])->name('index')->middleware('permission:departments.view');
        Route::post('/store', [DepartmentController::class, 'store'])->name('store')->middleware('permission:departments.create');
        Route::post('/update/{id}', [DepartmentController::class, 'update'])->name('update')->middleware('permission:departments.edit');
        Route::delete('/destroy/{id}', [DepartmentController::class, 'destroy'])->name('destroy')->middleware('permission:departments.delete');
    });

    // Client Routes
    Route::prefix('clients')->name('clients.')->group(function () {
        Route::get('/', [ClientController::class, 'index'])->name('index')->middleware('permission:clients.view');
        Route::get('/view/{id}', [ClientController::class, 'show'])->name('show')->middleware('permission:clients.view');
        Route::get('/create', [ClientController::class, 'create'])->name('create')->middleware('permission:clients.create');
        Route::post('/store', [ClientController::class, 'store'])->name('store')->middleware('permission:clients.create');
        Route::get('/edit/{id}', [ClientController::class, 'edit'])->name('edit')->middleware('permission:clients.edit');
        Route::post('/update/{id}', [ClientController::class, 'update'])->name('update')->middleware('permission:clients.edit');
        Route::delete('/destroy/{id}', [ClientController::class, 'destroy'])->name('destroy')->middleware('permission:clients.delete');
    });

    // Task Types
    Route::prefix('task-types')->name('task-types.')->group(function () {
        Route::get('/', [TaskTypeController::class, 'index'])->name('index')->middleware('permission:task_types.view');
        Route::post('/store', [TaskTypeController::class, 'store'])->name('store')->middleware('permission:task_types.create');
        Route::post('/update/{taskType}', [TaskTypeController::class, 'update'])->name('update')->middleware('permission:task_types.edit');
        Route::delete('/destroy/{taskType}', [TaskTypeController::class, 'destroy'])->name('destroy')->middleware('permission:task_types.delete');
    });

    Route::get('/checklist-report', [ReportController::class, 'checklistReport'])->name('checklist.index')->middleware('permission:reports.checklist_view');
    Route::get('/api/checklist-report', [ReportController::class, 'checklistReportData'])->name('api.checklist.index')->middleware('permission:reports.checklist_view');
    Route::get('/user-task-report', [ReportController::class, 'userTaskReport'])->name('userTaskReport.index')->middleware('permission:reports.usertaskreport_view');
    Route::get('/api/user-task-report', [ReportController::class, 'userTaskReportData'])->name('api.userTaskReport.index')->middleware('permission:reports.usertaskreport_view');
    Route::get('/user-based-task-report', [ReportController::class, 'userBasedTaskReport'])->name('api.userBasedTaskReport')->middleware('permission:reports.usertaskreport_view');
    Route::get('/slapolicy-report', [ReportController::class, 'slapolicylistReport'])->name('slapolicylistReport.index')->middleware('permission:reports.slapolicy_view');
    Route::get('/api/slapolicy-report', [ReportController::class, 'slaPolicyBasedTaskReport'])->name('api.slapolicylistReport.index')->middleware('permission:reports.slapolicy_view');

    // Task Routes
    Route::get('/tasks', [TaskController::class, 'indexView'])->name('tasks.index');
    Route::get('/my-tasks', [TaskController::class, 'myTaskView'])->name('mytasks.index');
    Route::get('/task-overview', [TaskController::class, 'taskOverview'])->name('tasks.overview');
    Route::get('/tasks/create', [TaskController::class, 'createView'])->name('tasks.create');
    Route::get('/tasks/view/{task}', [TaskController::class, 'show'])->name('tasks.show');
    Route::get('/tasks/edit/{task}', [TaskController::class, 'editView'])->name('tasks.edit');
    Route::post('/tasks/change-status/{task}', [TaskController::class, 'changeStatus'])->name('tasks.change-status');
    Route::post('/tasks/change-count/{task}', [TaskController::class, 'changeCount'])->name('tasks.change-count');

    // Template Routes
    Route::get('/templates/create-task-cronjob', [TemplateToTaskController::class, 'createTaskCronjob'])->name('templates.createTaskCronjob');
    Route::prefix('templates')->middleware(['auth', 'verified'])->group(function () {
        Route::get('/',               [TemplateJsonController::class, 'indexView'])->name('templates.index');
        Route::get('/create',         [TemplateJsonController::class, 'createView'])->name('templates.create');
        Route::get('/{template}/edit', [TemplateJsonController::class, 'editView'])->name('templates.edit');
        Route::get('/{template}',     [TemplateJsonController::class, 'show'])->name('templates.show');
        Route::get('/create-task-manually/{id}', [TemplateToTaskController::class, 'createTaskManually'])->name('templates.createTaskManually');
    });

    // Minutes of Meeting Routes
    Route::prefix('minutes')->name('minutes.')->group(function () {
        Route::get('/', [MoMController::class, 'index'])->name('index');
        Route::get('/create', [MoMController::class, 'create'])->name('create');
        Route::post('/store', [MoMController::class, 'store'])->name('store');
        Route::get('/edit/{id}', [MoMController::class, 'edit'])->name('edit');
        Route::put('/update/{id}', [MoMController::class, 'update'])->name('update');
        Route::get('/show/{id}', [MoMController::class, 'show'])->name('show');
        Route::delete('/destroy/{id}', [MoMController::class, 'destroy'])->name('destroy');

        // Additional routes
        Route::post('/generate', [MoMController::class, 'generateProfessional'])->name('generate');
        Route::get('/api/data', [MoMController::class, 'tableData'])->name('api');
    });

    Route::prefix('sla-policies')->name('sla_policies.')->group(function () {
        Route::get('/', [SlaPolicyController::class, 'indexView'])->name('index')->middleware('permission:sla_policies.view');
        Route::get('/create', [SlaPolicyController::class, 'createView'])->name('create')->middleware('permission:sla_policies.create');
        Route::get('/edit/{slaPolicy}', [SlaPolicyController::class, 'editView'])->name('edit')->middleware('permission:sla_policies.edit');
        Route::get('/fetch-sla-policies', [SlaPolicyController::class, 'fetch'])->name('api.sla_policies.fetch');
        Route::post('/', [SlaPolicyController::class, 'store'])->name('store')->middleware('permission:sla_policies.create');
        Route::put('/{slaPolicy}', [SlaPolicyController::class, 'update'])->name('update')->middleware('permission:sla_policies.edit');
        Route::delete('/{slaPolicy}', [SlaPolicyController::class, 'destroy'])->name('destroy')->middleware('permission:sla_policies.delete');
    });

    Route::prefix('api')->group(function () {
        // Tasks
        Route::get('/tasks', [TaskController::class, 'index'])->name('api.tasks.index');
        Route::post('/tasks', [TaskController::class, 'store'])->name('api.tasks.store');
        Route::post('/tasks/{task}', [TaskController::class, 'update'])->name('api.tasks.update');
        Route::delete('/tasks/{task}', [TaskController::class, 'destroy'])->name('api.tasks.destroy')->middleware('permission:tasks.delete');
        Route::get('/fetch-clients', [ClientController::class, 'fetch'])->name('api.clients.fetch');
        // Nested under a task (comments, reworks, feedbacks)
        Route::scopeBindings()->group(function () {
            Route::prefix('/tasks/{task}')->group(function () {

                // Comments (attachments handled inside store/update)
                Route::post('/comments', [TaskCommentController::class, 'store'])->name('api.tasks.comments.store');
                Route::match(['put', 'patch'], '/comments/{comment}', [TaskCommentController::class, 'update'])->name('api.tasks.comments.update');
                Route::delete('/comments/{comment}', [TaskCommentController::class, 'destroy'])->name('api.tasks.comments.destroy');
                Route::delete('/comments/{comment}/attachments/{attachment}', [TaskCommentController::class, 'destroyAttachment'])->name('api.tasks.comments.attachments.destroy');

                // Reworks
                Route::post('/reworks', [TaskReworkController::class, 'store'])->name('api.tasks.reworks.store');
                Route::match(['put', 'patch'], '/reworks/{rework}', [TaskReworkController::class, 'update'])->name('api.tasks.reworks.update');
                Route::delete('/reworks/{rework}', [TaskReworkController::class, 'destroy'])->name('api.tasks.reworks.destroy');

                // Feedbacks
                Route::post('/feedbacks', [TaskFeedbackController::class, 'store'])->name('api.tasks.feedbacks.store');
                Route::match(['put', 'patch'], '/feedbacks/{feedback}', [TaskFeedbackController::class, 'update'])->name('api.tasks.feedbacks.update');
                Route::delete('/feedbacks/{feedback}', [TaskFeedbackController::class, 'destroy'])->name('api.tasks.feedbacks.destroy');
            });
        });
        // Templates
        Route::get('/',        [TemplateJsonController::class, 'index'])->name('api.templates.index');
        Route::post('/',       [TemplateJsonController::class, 'store'])->name('api.templates.store');
        Route::put('/{template}',  [TemplateJsonController::class, 'update'])->name('api.templates.update');
        Route::delete('/{template}', [TemplateJsonController::class, 'destroy'])->name('api.templates.destroy');
        // Task Types
        Route::get('/task-types', [TaskTypeController::class, 'tableData'])->name('api.task-types.index')->middleware('permission:task_types.view');

        //clients
        Route::get('clients', [ClientController::class, 'tableData'])->name('api.clients.index')->middleware('permission:clients.view');

        //users
        Route::get('users', [UserController::class, 'tableData'])->name('api.users.index');
        Route::get('/fetch-users', [UserController::class, 'fetch'])->name('api.users.fetch');
        // Filters

        Route::prefix('filters')->name('api.filters.')->group(function () {
            Route::get('/clients', [FiltersController::class, 'getClients'])->name('clients');
            Route::get('/users', [FiltersController::class, 'getUsers'])->name('users');
        });
    });

    Route::get('/scripts/users-import', [ScriptController::class, 'handleUsersImport'])->name('handleUsersImport');
    Route::get('/scripts/onboard-mails', [ScriptController::class, 'handleOnBoardingMails'])->name('handleOnBoardingMails');
});

require __DIR__ . '/settings.php';
require __DIR__ . '/auth.php';