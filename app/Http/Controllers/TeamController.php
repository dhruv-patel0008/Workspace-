<?php

namespace App\Http\Controllers;

use App\Models\Team;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class TeamController extends Controller
{
    public function index(){
        $teams = Team::with(['lead'])->withCount('members')->get();
        return inertia('teams/index', [
            'teams' => $teams,
        ]);
    }

    public function create(){
        $managers = User::headsAndTeamLeads()->with('department')->orderBy('name')->get();

        $users = User::with(['department'])
            ->where('is_department_head', "!=", 1)
            ->whereNotIn('id', $managers->pluck('id'))
        ->get();

        return inertia('teams/create',[
            'users' => $users,
            'managers' => $managers,
        ]);
    }

    public function store(Request $request){
        $request->validate([
            'name' => 'required|string|max:255',
            'description' => 'nullable|string',
            'lead.id' => 'nullable|exists:users,id',
        ]);

        $team = Team::create([
            'name' => $request->input('name'),
            'description' => $request->input('description'),
            'lead_id' => $request->input('lead.id'),
            'created_by' => Auth::id()
        ]);

        if($request->has('members')){
            $team->members()->attach(collect($request->input('members'))->pluck('id')->toArray());
        }

        return redirect()->route('teams.index')->with('success', 'Team created successfully.');
    }

    public function edit($id){
        $managers = User::headsAndTeamLeads()->with('department')->orderBy('name')->get();

        $users = User::with(['department'])
            ->where('is_department_head', "!=", 1)
            ->whereNotIn('id', $managers->pluck('id'))
        ->get();

        $team = Team::with([
            'lead',
            'members' => function ($query) {
                $query->orderBy('name', 'asc');
            },
            'members.department'
        ])->findOrFail($id);

        return inertia('teams/edit',[
            'team' => $team,
            'users' => $users,
            'managers' => $managers,
        ]);
    }

    public function update($id, Request $request){
        $request->validate([
            'name' => 'required|string|max:255',
            'description' => 'nullable|string',
            'lead.id' => 'nullable|exists:users,id',
        ]);

        $team = Team::findOrFail($id);
        $team->update([
            'name' => $request->input('name'),
            'description' => $request->input('description'),
            'lead_id' => $request->input('lead.id'),
        ]);

        if($request->has('members')){
            $team->members()->sync(collect($request->input('members'))->pluck('id')->toArray());
        }

        return redirect()->route('teams.index')->with('success', 'Team updated successfully.');
    }

    public function show($id){

        $team = Team::with([
            'lead',
            'clients',
            'members' => function ($query) {
                $query->orderBy('name', 'asc');
            }
        ])->findOrFail($id);

        return inertia('teams/show',[
            'team' => $team,
        ]);
    }

}