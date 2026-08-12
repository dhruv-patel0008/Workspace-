<?php

use App\Http\Controllers\ClientController;
use App\Http\Controllers\UtilityController;
use App\Http\Controllers\DepartmentController;
use App\Http\Controllers\FiltersController;
use App\Http\Controllers\DashboardController;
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
use App\Http\Controllers\ServiceController;
use App\Http\Controllers\TemplateToTaskController;
use App\Http\Controllers\DesignFilesController;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

Route::get('/', function () {
    // return Inertia::render('welcome');
    return redirect()->route('login');
})->name('home');
Route::get('/run-schedule', function () { Artisan::call('schedule:run'); });
Route::get('/run-mail-daily-checklist', function () { Artisan::call('report:daily-checklist'); });
Route::get('/run-check-user-activity', function () { Artisan::call('erp:check-activity'); });
Route::get('/run-check-client-status', function () { Artisan::call('clients:mark-inactive'); });
Route::get('/run-design-send', [DesignFilesController::class, 'runDesignSend']);
Route::get('/run-feedback-cron', [DesignFilesController::class, 'runFeedbackCron']);

Route::middleware(['auth', 'active.user', 'verified', 'confirm.client.support'])->group(function () {

    Route::get('dashboard', DashboardController::class)->name('dashboard');

    Route::get('/confirm-client-support', [UserController::class, 'getConfirmClientSupportView'])
        ->withoutMiddleware('confirm.client.support')
        ->name('confirm.client.support');
    Route::post('/confirm-client-support', [UserController::class, 'postClientSupportConfirmation'])
        ->withoutMiddleware('confirm.client.support')
        ->name('confirm.client.support.submit');

    // User Routes
    Route::prefix('users')->name('users.')->group(function () {
        Route::get('/', [UserController::class, 'index'])->name('index')->middleware('permission:users.view');
        Route::get('/create', [UserController::class, 'create'])->name('create')->middleware('permission:users.create');
        Route::post('/store', [UserController::class, 'store'])->name('store')->middleware('permission:users.create');
        Route::get('/edit/{id}', [UserController::class, 'edit'])->name('edit')->middleware('permission:users.edit');
        Route::post('/update/{id}', [UserController::class, 'update'])->name('update')->middleware('permission:users.edit');
        Route::delete('/destroy/{id}', [UserController::class, 'destroy'])->name('destroy')->middleware('permission:users.delete');
        Route::post('/activate/{id}', [UserController::class, 'activate'])->name('activate')->middleware('permission:users.delete');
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

    // Service Routes
    Route::prefix('services')->name('services.')->group(function () {
        Route::get('/', [ServiceController::class, 'index'])->name('index')->middleware('permission:services.view');
        Route::get('/create', [ServiceController::class, 'create'])->name('create')->middleware('permission:services.create');
        Route::post('/store', [ServiceController::class, 'store'])->name('store')->middleware('permission:services.create');
        Route::get('/edit/{service}', [ServiceController::class, 'edit'])->name('edit')->middleware('permission:services.edit');
        Route::post('/update/{service}', [ServiceController::class, 'update'])->name('update')->middleware('permission:services.edit');
        Route::delete('/destroy/{service}', [ServiceController::class, 'destroy'])->name('destroy')->middleware('permission:services.delete');
        Route::post('/bulk-assign-task-types', [ServiceController::class, 'bulkAssignTaskTypes'])->name('bulk_assign_task_types')->middleware('permission:services.edit');
        Route::post('/bulk-assign-clients', [ServiceController::class, 'bulkAssignClients'])->name('bulk_assign_clients')->middleware('permission:services.edit');
    });

    // Task Types
    Route::prefix('task-types')->name('task-types.')->group(function () {
        Route::get('/', [TaskTypeController::class, 'index'])->name('index')->middleware('permission:task_types.view');
        Route::post('/store', [TaskTypeController::class, 'store'])->name('store')->middleware('permission:task_types.create');
        Route::post('/update/{taskType}', [TaskTypeController::class, 'update'])->name('update')->middleware('permission:task_types.edit');
        Route::delete('/destroy/{taskType}', [TaskTypeController::class, 'destroy'])->name('destroy')->middleware('permission:task_types.delete');
    });

    // Report Routes
    Route::get('/checklist-report', [ReportController::class, 'checklistReport'])->name('checklist.index')->middleware('permission:reports.checklist_view');
    Route::get('/api/checklist-report', [ReportController::class, 'checklistReportData'])->name('api.checklist.index')->middleware('permission:reports.checklist_view');

    Route::get('/reports/blocker-report', [ReportController::class, 'blockerReport'])->name('blocker.index')->middleware('permission:reports.blocker_report_view');
    Route::get('/api/blocker-report', [ReportController::class, 'blockerReportData'])->name('api.blocker.index')->middleware('permission:reports.blocker_report_view');

    Route::get('/user-task-report', [ReportController::class, 'userTaskReport'])->name('userTaskReport.index')->middleware('permission:reports.usertaskreport_view');
    Route::get('/api/user-task-report', [ReportController::class, 'userTaskReportData'])->name('api.userTaskReport.index')->middleware('permission:reports.usertaskreport_view');
    Route::get('/user-based-task-report', [ReportController::class, 'userBasedTaskReport'])->name('api.userBasedTaskReport')->middleware('permission:reports.usertaskreport_view');
    Route::get('/analytics/sla-dashboard', [ReportController::class, 'slapolicylistReport'])->name('slapolicylistReport.index')->middleware('permission:reports.slapolicy_view');
    Route::get('/api/slapolicy-report', [ReportController::class, 'slaPolicyBasedTaskReport'])->name('api.slapolicylistReport.index')->middleware('permission:reports.slapolicy_view');

    Route::get('/employee-utilization-report', [ReportController::class, 'employeeUtilizationReport'])->name('employeeUtilizationReport.index')->middleware('permission:reports.employee_utilization_view');
    Route::get('/api/employee-utilization-report', [ReportController::class, 'employeeUtilizationReportData'])->name('api.employeeUtilizationReport.index')->middleware('permission:reports.employee_utilization_view');

    Route::get('/reports/customer-project-report', [ReportController::class, 'customerProjectReport'])->name('customerProjectReport.index')->middleware('permission:reports.customer_project_view');
    Route::get('/api/customer-project-report', [ReportController::class, 'customerProjectReportData'])->name('api.customerProjectReport.index')->middleware('permission:reports.customer_project_view');

    Route::get('/reports/department-report', [ReportController::class, 'departmentReport'])->name('departmentReport.index')->middleware('permission:reports.department_report_view');
    Route::get('/api/department-report', [ReportController::class, 'departmentReportData'])->name('api.departmentReport.index')->middleware('permission:reports.department_report_view');

    Route::get('/reports/client-detailed-report', [ReportController::class, 'clientDetailedReport'])->name('clientDetailedReport.index')->middleware('permission:reports.client_detailed_view');
    Route::get('/api/client-detailed-report', [ReportController::class, 'clientDetailedReportData'])->name('api.clientDetailedReportData')->middleware('permission:reports.client_detailed_view');

    Route::get('/reports/user-detailed-report', [ReportController::class, 'userDetailedReport'])->name('userDetailedReport.index')->middleware('permission:reports.user_detailed_report_view');
    Route::get('/api/user-detailed-report', [ReportController::class, 'userDetailedReportData'])->name('api.userDetailedReport.index')->middleware('permission:reports.user_detailed_report_view');

    Route::get('/reports/feedback-logs', [ReportController::class, 'feedbackLogsReport'])->name('feedbackLogs.index')->middleware('permission:reports.feedback_logs_view');
    Route::get('/api/feedback-logs', [ReportController::class, 'feedbackLogsReportData'])->name('api.feedbackLogs.index')->middleware('permission:reports.feedback_logs_view');

    // Task Routes
    Route::get('/tasks', [TaskController::class, 'indexView'])->name('tasks.index');
    Route::get('/my-tasks', [TaskController::class, 'myTaskView'])->name('mytasks.index');
    Route::get('/task-overview', [TaskController::class, 'taskOverview'])->name('tasks.overview');
    Route::get('/tasks/create', [TaskController::class, 'createView'])->name('tasks.create');
    Route::get('/tasks/view/{task}', [TaskController::class, 'show'])->name('tasks.show');
    Route::get('/tasks/edit/{task}', [TaskController::class, 'editView'])->name('tasks.edit');
    Route::post('/tasks/change-status/{task}', [TaskController::class, 'changeStatus'])->name('tasks.change-status');
    Route::post('/tasks/change-count/{task}', [TaskController::class, 'changeCount'])->name('tasks.change-count');
    Route::post('/tasks/toggle-flag/{task}', [TaskController::class, 'toggleFlag'])->name('tasks.toggle-flag');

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
        Route::post('/{id}/email', [UtilityController::class, 'sendEmail'])->name('email.send');
    });

    // SLA Policy Routes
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
        Route::get('/fetch-userAndClients', [UtilityController::class, 'userAndClientsApi'])->name('api.userAndClients.fetch');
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

        // Services
        Route::get('/services', [ServiceController::class, 'tableData'])->name('api.services.index')->middleware('permission:services.view');
        Route::get('/services/bypass-code', [ServiceController::class, 'getBypassCode'])->name('api.services.bypass_code')->middleware('permission:services.bypass_code');
        Route::post('/services/verify-bypass-code', [ServiceController::class, 'verifyBypassCode'])->name('api.services.verify_bypass_code');

        //clients
        Route::get('clients', [ClientController::class, 'tableData'])->name('api.clients.index')->middleware('permission:clients.view');

        //users
        Route::get('users', [UserController::class, 'tableData'])->name('api.users.index');
        Route::get('/fetch-users', [UserController::class, 'fetch'])->name('api.users.fetch');
        // Filters

        Route::prefix('filters')->name('api.filters.')->group(function () {
            Route::get('/clients', [FiltersController::class, 'getClients'])->name('clients');
            Route::get('/users', [FiltersController::class, 'getUsers'])->name('users');
            Route::get('/project-managers', [FiltersController::class, 'getProjectManagers'])->name('project-managers');
        });
    });

    Route::get('/scripts/users-import', [ScriptController::class, 'handleUsersImport'])->name('handleUsersImport');
    Route::get('/scripts/onboard-mails', [ScriptController::class, 'handleOnBoardingMails'])->name('handleOnBoardingMails');
    Route::get('/scripts/storage-link', [ScriptController::class, 'runStorageLink'])->name('handleStorageLink');
});

require __DIR__ . '/settings.php';
require __DIR__ . '/auth.php';
