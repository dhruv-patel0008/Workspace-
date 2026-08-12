<?php

namespace App\Http\Controllers;

use App\Models\Client;
use App\Models\ClientContact;
use App\Models\Service;
use App\Models\Team;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;
use Inertia\Response;

class ClientController extends Controller
{
    public function index(): Response
    {
        return Inertia::render('client/index', [
            'teams' => Team::orderBy('name')->get(['id', 'name']), // needed by filter
        ]);
    }

    /* ---------- JSON feed consumed by React table ------------------ */
    public function tableData(Request $request)
    {
        $query = Client::query()
            ->with(['client_contacts', 'team']) // keep relationships
            ->select('clients.*')
            ->leftJoin('teams', 'teams.id', '=', 'clients.team_id');

        /* free-text search (name, email, team name) */
        if ($request->filled('q')) {
            $term = '%'.str_replace('%', '\%', $request->query('q')).'%';
            $query->where(function ($q) use ($term) {
                $q->where('clients.name', 'like', $term)
                ->orWhere('clients.email', 'like', $term)
                ->orWhereHas('team', fn($t) => $t->where('teams.name', 'like', $term));
            });
        }

        /* filters */
        if ($request->filled('status') && $request->query('status') !== 'all') {
            $query->where('clients.status', $request->query('status'));
        }
        if ($request->filled('service_type') && $request->query('service_type') !== 'all') {
            $query->where('clients.service_type', $request->query('service_type'));
        }
        if ($request->filled('team') && $request->query('team') !== 'all') {
            $query->where('clients.team_id', $request->integer('team'));
        }

        /* sorting */
        $sortMap = [
            'name'          => 'clients.name',
            'status'        => 'clients.status',
            'service_type'  => 'clients.service_type',
            'team'          => 'teams.name',
            'created_at'    => 'clients.created_at',
        ];
        $sort = $sortMap[$request->query('sort', 'created_at')] ?? 'clients.name';
        $dir  = $request->query('dir') === 'desc' ? 'desc' : 'asc';
        $query->orderBy($sort, $dir);

        $perPage = min(max((int)$request->query('per_page', 25), 1), 100);

        return response()->json($query->paginate($perPage));
    }
    public function show($id)
    {
        $client = Client::with(['client_contacts', 'team.lead', 'support_person1', 'support_person2'])->findOrFail($id);

        return Inertia::render('client/show', [
            'client' => $client,
        ]);
    }

    public function create()
    {
        $support_managers = User::active()->where('is_department_head', 1)->get();
        $teams = Team::all();
        $services = Service::orderBy('name')->get(['id', 'name']);

        return Inertia::render('client/create', [
            'support_managers' => $support_managers,
            'teams'            => $teams,
            'services'         => $services,
        ]);
    }

    public function store(Request $request)
    {
        // Validate the incoming request data
        $request->validate([
            'name' => 'required|string|max:255',
            'status' => 'required|in:active,inactive',
            'service_type' => 'required|in:recurring,one_time',
            'services' => 'nullable|string|max:255',
            'email' => 'required|email|max:255',
            'mobile' => 'nullable|string|max:20',
            'accent_color' => 'nullable|string|max:7',
            'logoFile' => 'nullable|file|mimes:jpg,jpeg,png|max:2048',
            'team.id' => 'nullable|exists:teams,id',
            'support_person1.id' => 'nullable|exists:users,id',
            'support_person2.id' => 'nullable|exists:users,id',
        ]);

        // Handle the logo upload
        if ($request->hasFile('logoFile') && $request->file('logoFile')->isValid()) {

            // store the logo in the public directory
            $logoPath = $request->file('logoFile')->storeAs(
                'logos',
                time() . '_' . rand(10000, 99999) . '.' . $request->file('logoFile')->extension(),
                'public'
            );
        }

        // Create and store the client record
        $client = Client::create([
            'name' => $request->input('name'),
            'status' => $request->input('status', 'active'),
            'service_type' => $request->input('service_type'),
            'services' => $request->input('services'),
            'email' => $request->input('email'),
            'mobile' => $request->input('mobile'),
            'accent_color' => $request->input('accent_color'),
            'logo' => isset($logoPath) ? $logoPath : null,
            'onboarding_date' => $request->input('onboarding_date'),
            'team_id' => $request->input('team.id'),
            'support_person1_id' => $request->input('support_person1.id'),
            'support_person2_id' => $request->input('support_person2.id'),
            'created_by' => Auth::user()->id,
        ]);

        if (!empty($client->id) && !empty($request->client_contacts)) {
            foreach ($request->client_contacts as $contact) {
                if (!empty($contact['name']) && !empty($contact['email'])) {
                    $contact = ClientContact::create([
                        'name' => $contact['name'],
                        'email' => $contact['email'],
                        'mobile' => $contact['mobile'] ?? null,
                        'client_id' => $client->id,
                    ]);
                }
            }
        }

        // Sync services
        $serviceIds = collect($request->input('service_ids', []))->filter()->values()->toArray();
        $client->assigned_services()->sync($serviceIds);

        // Return a success response
        return redirect()->route('clients.index')->with('success', 'Client created successfully');
    }

    public function edit($id)
    {
        $client = Client::with(['client_contacts', 'team', 'support_person1', 'support_person2', 'assigned_services:id'])->findOrFail($id);
        $support_managers = User::where('is_department_head', 1)
            ->where(function ($q) use ($client) {
                $q->where('status', 'active')
                    ->orWhere('id', $client->support_person1_id)
                    ->orWhere('id', $client->support_person2_id);
            })
            ->get();
        $teams = Team::all();
        $services = Service::orderBy('name')->get(['id', 'name']);

        return Inertia::render('client/edit', [
            'client'           => $client,
            'support_managers' => $support_managers,
            'teams'            => $teams,
            'services'         => $services,
        ]);
    }

    public function update(Request $request, $id)
    {
        // Validate the incoming request data
        $request->validate([
            'name' => 'required|string|max:255',
            'status' => 'required|in:active,inactive',
            'service_type' => 'required|in:recurring,one_time',
            'services' => 'nullable|string|max:255',
            'email' => 'required|email|max:255',
            'mobile' => 'nullable|string|max:20',
            'accent_color' => 'nullable|string|max:7',
            'logoFile' => 'nullable|file|mimes:jpg,jpeg,png|max:2048',
            'team.id' => 'nullable|exists:teams,id',
            'support_person1.id' => 'nullable|exists:users,id',
            'support_person2.id' => 'nullable|exists:users,id',
        ]);

        // Find the client record
        $client = Client::findOrFail($id);

        // Handle the logo upload
        if ($request->hasFile('logoFile') && $request->file('logoFile')->isValid()) {
            $logoPath = $request->file('logoFile')->storeAs(
                'logos',
                time() . '_' . rand(10000, 99999) . '.' . $request->file('logoFile')->extension(),
                'public'
            );
            $client->logo = $logoPath;
        }

        // Update the client record
        $client->update([
            'name' => $request->input('name'),
            'status' => $request->input('status'),
            'service_type' => $request->input('service_type'),
            'services' => $request->input('services'),
            'email' => $request->input('email'),
            'mobile' => $request->input('mobile'),
            'accent_color' => $request->input('accent_color'),
            'onboarding_date' => $request->input('onboarding_date'),
            'team_id' => $request->input('team.id', $client->team_id),
            'support_person1_id' => $request->input('support_person1.id'),
            'support_person2_id' => $request->input('support_person2.id'),
        ]);

        // Delete client contacts that are not in the updated client contacts array
        $updatedContactIds = collect($request->client_contacts)->pluck('id')->filter()->toArray();
        ClientContact::where('client_id', $client->id)->whereNotIn('id', $updatedContactIds)->delete();

        // Update client contacts
        if (!empty($request->client_contacts)) {
            foreach ($request->client_contacts as $contact) {
                $existingContact = ClientContact::find($contact['id'] ?? -1);
                if ($existingContact) {
                    $existingContact->update([
                        'name' => $contact['name'],
                        'email' => $contact['email'],
                        'mobile' => $contact['mobile'] ?? null,
                    ]);
                } else if (!empty($contact['name']) && !empty($contact['email'])) {
                    ClientContact::create([
                        'name' => $contact['name'],
                        'email' => $contact['email'],
                        'mobile' => $contact['mobile'] ?? null,
                        'client_id' => $client->id,
                    ]);
                }
            }
        }

        // Sync services
        $serviceIds = collect($request->input('service_ids', []))->filter()->values()->toArray();
        $client->assigned_services()->sync($serviceIds);

        // Return a success response
        return redirect()->route('clients.index')->with('success', 'Client updated successfully');
    }

    public function destroy($id)
    {
        $client = Client::findOrFail($id);
        $client->delete();

        // Also delete associated client contacts
        ClientContact::where('client_id', $id)->delete();

        return redirect()->route('clients.index')->with('success', 'Client deleted successfully');
    }

    public function fetch()
    {
        try {
            $clients = Client::active()->orderBy('name')->get();

            return response()->json([
                'success' => true,
                'data' => $clients,
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Error fetching clients: ' . $e->getMessage(),
            ], 500);
        }

    }
}
