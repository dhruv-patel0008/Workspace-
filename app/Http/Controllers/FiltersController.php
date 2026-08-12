<?php

namespace App\Http\Controllers;

use App\Models\Client;
use App\Models\User;
use Illuminate\Http\Request;

class FiltersController extends Controller
{
    public function getClients(Request $request)
    {
        // if(!$request->ajax()) return [];

        $q = $request->input('q');
        if (empty($q)) return [];

        $clients = Client::active()
            ->where('name', 'like', '%' . $q . '%')
            ->select('id', 'name')
            ->get()
            ->toArray();

        return response()->json([
            'data' => $clients
        ]);
    }

    public function getUsers(Request $request)
    {
        // if(!$request->ajax()) return [];

        $q = $request->input('q');
        if (empty($q)) return [];

        $clients = User::active()
            ->where('name', 'like', '%' . $q . '%')
            ->select('id', 'name')
            ->get()
            ->toArray();

        return response()->json([
            'data' => $clients
        ]);
    }

    public function getProjectManagers(Request $request)
    {
        $q = $request->input('q');
        if (empty($q)) return [];

        $projectManagers = User::active()
            ->whereHas('teamsLed', function ($query) {})
            ->where('name', 'like', '%' . $q . '%')
            ->select('id', 'name')
            ->get()
            ->toArray();

        return response()->json([
            'data' => $projectManagers
        ]);
    }
}
