<?php

namespace App\Http\Controllers;

use App\Http\Requests\SlaPolicyRequest;
use App\Models\SlaPolicy;
use Inertia\Inertia;
use Inertia\Response;

class SlaPolicyController extends Controller
{
    public function indexView()
    {
        return Inertia::render('sla-policies/index', [
            'data' => SlaPolicy::orderBy('name')->get()
        ]);
    }

    public function fetch()
    {
        return response()->json(
            SlaPolicy::when(request('q'), fn($q, $term) =>
                        $q->where('name', 'like', "%{$term}%")
                    )
                    ->orderBy('name')
                    ->paginate(request('pageSize', 10))
        );
    }
    public function createView()
    {
        return Inertia::render('sla-policies/create');
    }

    public function editView(SlaPolicy $slaPolicy)
    {
        return Inertia::render('sla-policies/edit', [
            'slaPolicy' => $slaPolicy
        ]);
    }
    public function store(SlaPolicyRequest $request)
    {
        SlaPolicy::create($request->validated());

        return redirect()->route('sla_policies.index')
                         ->with('success', 'SLA Policy created.');
    }

    public function update(SlaPolicyRequest $request, SlaPolicy $slaPolicy)
    {
        $slaPolicy->update($request->validated());

        return redirect()->route('sla_policies.index')
                         ->with('success', 'SLA Policy updated.');
    }

    public function destroy(SlaPolicy $slaPolicy)
    {
        $slaPolicy->delete();
        return redirect()->route('sla_policies.index')
                         ->with('success', 'SLA Policy deleted.');
    }
}