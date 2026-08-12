<?php

namespace App\Http\Controllers;

use App\Http\Requests\TemplateJsonRequest;
use App\Models\Client;
use App\Models\TaskType;
use App\Models\Template;
use App\Models\User;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;
use Inertia\Response;

class TemplateJsonController extends Controller
{
    /* ---------- Inertia pages ---------- */
    public function indexView(): Response
    {
        return Inertia::render('templates/index', [
            'taskTypes' => TaskType::orderBy('name')->get(['id', 'name']),
        ]);
    }

    public function createView(): Response
    {
        $headsAndLeads = User::active()
            ->where(function ($q) {
                $q->where('is_team_lead', true)
                    ->orWhere('is_department_head', true);
            })
            // ->when(!Auth::user()->can('users.consume_all'), fn($q) =>
            //     $q->where('department_id', Auth::user()->department_id)
            // )
            ->orderBy('name')
            ->get(['id', 'name','department_id']);

        return Inertia::render('templates/create', [
            'clients'   => Client::orderBy('name')->get(['id', 'name']),
            'users'     => User::active()->where('department_id', Auth::user()->department_id)
                                ->orderBy('name')->get(['id', 'name']),
            'taskTypes' => TaskType::where('department_id', Auth::user()->department_id)
                                ->orderBy('name')->get(),
            'headsAndLeads' => $headsAndLeads,
        ]);
        return Inertia::render('templates/index');
    }

    public function editView(Template $template): Response
    {
        // dd($template);
        $headsAndLeads = User::active()
            ->where(function ($q) {
                $q->where('is_team_lead', true)
                    ->orWhere('is_department_head', true);
            })
            // ->when(!Auth::user()->can('users.consume_all'), fn($q) =>
            //     $q->where('department_id', Auth::user()->department_id)
            // )
            ->orderBy('name')
            ->get(['id', 'name','department_id']);

        return Inertia::render('templates/edit', [
            'template'  => $template, // already contains template_data & recurring_data
            'clients'   => Client::orderBy('name')->get(),
            'users'     => User::active()->where('department_id', Auth::user()->department_id)
                                ->orderBy('name')->get(['id', 'name']),
            'taskTypes' => TaskType::where('department_id', Auth::user()->department_id)
                                ->orderBy('name')->get(),
            'headsAndLeads' => $headsAndLeads,
        ]);
    }

    public function show(Template $template): Response
    {
        return Inertia::render('templates/show', [
            'template' => $template,
            'taskTypes' => TaskType::orderBy('name')->get(['id', 'name']),
            'clients' => Client::orderBy('name')->get(['id', 'name']),
            'users' => User::active()->where('department_id', Auth::user()->department_id)
                                ->orderBy('name')->get(['id', 'name']),
            'headsAndLeads' => User::active()
                ->where(function ($q) {
                    $q->where('is_team_lead', true)
                        ->orWhere('is_department_head', true);
                })
                // ->when(!Auth::user()->can('users.consume_all'), fn($q) =>
                //     $q->where('department_id', Auth::user()->department_id)
                // )
                ->orderBy('name')
                ->get(['id', 'name','department_id']),
        ]);
    }

    /* ---------- JSON API ---------- */
    public function index()
    {
        return response()->json(
            Template::with('creator:id,name')
                    ->when(request('q'), fn($q, $term) =>
                        $q->where('name', 'like', "%{$term}%")
                    )
                    ->orderBy('name')
                    ->paginate(25)
        );
    }

    public function store(TemplateJsonRequest $request)
    {
        Template::create([
            'name'           => $request->name,
            'is_recurring'   => $request->is_recurring,
            'template_data'  => $request->template_data,
            'recurring_data' => $request->recurring_data ?? null,
            'created_by'     => Auth::id(),
        ]);

        return redirect()->route('templates.index')
                         ->with('success', 'Template created');
    }

    public function update(TemplateJsonRequest $request, Template $template)
    {
// dd($request, $template);
        $template->update([
            'name'           => $request->name,
            'is_recurring'   => $request->is_recurring,
            'template_data'  => $request->template_data,
            'recurring_data' => $request->recurring_data ?? null,
        ]);

        return redirect()->route('templates.index')
                         ->with('success', 'Template updated');
    }

    public function destroy(Template $template)
    {
        $template->delete(); // soft
        return redirect()->route('templates.index')
                         ->with('success', 'Template deleted');
    }
}