<?php

namespace App\Http\Controllers;

use App\Models\Department;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class DepartmentController extends Controller
{
    public function index(){
        $departments = Department::withCount(['users'])->get();
        return inertia('departments/index',[
            'departments' => $departments
        ]);
    }

    public function store(Request $request){
        $request->validate([
            'name' => 'required|string|max:255',
        ]);

        $department = Department::create([
            'name' => $request->input('name'),
            'description' => $request->input('description'),
            'created_by' => Auth::user()->id
        ]);

        return redirect()->route('departments.index')->with('success', 'Record created successfully');
    }

    public function update($id, Request $request){
        $request->validate([
            'name' => 'required|string|max:255',
        ]);

        $department = Department::findOrFail($id);
        $department->update([
            'name' => $request->input('name'),
            'description' => $request->input('description'),
        ]);

        return redirect()->route('departments.index')->with('success', 'Record updated successfully');
    }

    public function destroy($id){
        $department = Department::findOrFail($id);
        $department->delete();

        return redirect()->route('departments.index')->with('success', 'Record deleted successfully');
    }
}
