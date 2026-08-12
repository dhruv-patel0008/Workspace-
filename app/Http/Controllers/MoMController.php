<?php

namespace App\Http\Controllers;

use App\Models\Client;
use App\Models\MeetingMinute;
use App\Models\User;
use Exception;
use Illuminate\Support\Facades\Auth;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use Illuminate\Http\JsonResponse;
use Gemini\Laravel\Facades\Gemini;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Validator;
use Illuminate\Contracts\Validation\Validator as ValidatorContract;

class MoMController extends Controller
{
    /* ---------- CREATE (blank form) ---------- */
    public function create()
    {
        $clients = Client::orderBy('name')->get(['id', 'name']);
        return Inertia::render('minutes/create', [
            'clients'   => $clients,
            'editMode'  => false,
            'initial'   => null,
        ]);
    }

    /**
     * Display the Inertia page with the React table.
     */
    public function index(): Response
    {
        // permissions (remove if you do not use Spatie)
        // $this->authorize('viewAny', MeetingMinute::class);

        return Inertia::render('minutes/index', [
            'clients'  => Client::orderBy('name')->get(['id', 'name']),
            'creators' => User::active()->select('id', 'name')->orderBy('name')->get(),
        ]);
    }

    /**
     * JSON feed for the React table.
     */
    public function tableData(Request $request)
    {
        // $this->authorize('viewAny', MeetingMinute::class);

        $query = MeetingMinute::query()
            ->with(['client', 'creator']) // relations used in table
            ->select('meeting_minutes.*');

        /* ---------- free-text search ---------- */
        if ($request->filled('q')) {
            $term = '%' . str_replace('%', '\%', $request->query('q')) . '%';
            $query->where(function ($q) use ($term) {
                $q->where('meeting_minutes.raw_minutes', 'like', $term)
                ->orWhere('meeting_minutes.professional_mom', 'like', $term) // Fixed: removed extra dot
                ->orWhereHas('client', fn($b) => $b->where('name', 'like', $term));
            });
        }

        /* ---------- filters ---------- */
        if ($request->filled('client_id') && $request->query('client_id') !== 'all') {
            $query->where('meeting_minutes.client_id', $request->integer('client_id'));
        }

        if ($request->filled('created_by') && $request->query('created_by') !== 'all') {
            $query->where('meeting_minutes.created_by', $request->integer('created_by'));
        }

        // Date range filters - these work perfectly with the DateRangePicker
        if ($request->filled('from')) {
            $query->whereDate('meeting_minutes.meeting_date', '>=', $request->query('from'));
        }

        if ($request->filled('to')) {
            $query->whereDate('meeting_minutes.meeting_date', '<=', $request->query('to'));
        }

        /* ---------- sorting ---------- */
        $sortMap = [
            'client'       => 'clients.name',
            'meeting_date' => 'meeting_minutes.meeting_date',
            'created_by'   => 'users.name',
            'created_at'   => 'meeting_minutes.created_at',
        ];
        $sort = $sortMap[$request->query('sort', 'meeting_date')] ?? 'meeting_minutes.meeting_date';
        $dir  = $request->query('dir') === 'asc' ? 'asc' : 'desc';
        $query->leftJoin('clients', 'clients.id', '=', 'meeting_minutes.client_id')
            ->leftJoin('users', 'users.id', '=', 'meeting_minutes.created_by')
            ->orderBy($sort, $dir)
            ->select('meeting_minutes.*'); // re-select to avoid ambiguous columns

        /* ---------- pagination ---------- */
        $perPage = min(max((int)$request->query('per_page', 25), 1), 100);
        return response()->json($query->paginate($perPage));
    }

    /**
     * Display a single record (optional).
     */
    public function show($id)
    {
        $minutes = MeetingMinute::findOrFail($id);
        // $this->authorize('view', $minutes);
        return Inertia::render('minutes/show', [
            'minutes' => $minutes->load('client', 'creator'),
        ]);
    }

    /**
     * Delete a single record (used by the table delete button).
     */
    public function destroy($id)
    {
        $minutes = MeetingMinute::findOrFail($id);
        // $this->authorize('delete', $minutes);
        $minutes->delete();
        return back()->with('success', 'Minutes deleted.');
    }

    /* ---------- EDIT (populate form) ---------- */
    public function edit($id)
    {
        $minute = MeetingMinute::findOrFail($id);
        return Inertia::render('minutes/edit', [
            'clients' => Client::orderBy('name')->get(['id', 'name']),
            'minutes' => $minute->only(['id', 'client_id', 'meeting_date', 'meeting_time', 'meeting_end_date', 'meeting_end_time', 'notes', 'raw_minutes', 'professional_mom']), // already contains client_id, meeting_date, etc.
        ]);

    }

    /**
     * Adds an error to meeting_end_time when the combined end date/time
     * is not strictly after the combined start date/time.
     */
    private function validateMeetingEndAfterStart(ValidatorContract $validator): void
    {
        $validator->after(function ($validator) {
            $data = $validator->getData();
            if (empty($data['meeting_date']) || empty($data['meeting_time'])
                || empty($data['meeting_end_date']) || empty($data['meeting_end_time'])) {
                return;
            }

            $start = Carbon::parse($data['meeting_date'] . ' ' . $data['meeting_time']);
            $end = Carbon::parse($data['meeting_end_date'] . ' ' . $data['meeting_end_time']);

            if (!$end->greaterThan($start)) {
                $validator->errors()->add('meeting_end_time', 'Meeting end must be after the start time.');
            }
        });
    }

    /* ---------- STORE ---------- */
    public function store(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'client_id'         => 'required|exists:clients,id',
            'meeting_date'      => 'required|date',
            'meeting_time'      => 'required|date_format:H:i',
            'meeting_end_date'  => 'required|date',
            'meeting_end_time'  => 'required|date_format:H:i',
            'notes'             => 'nullable|string',
            'raw_minutes'       => 'required|string',
            'professional_mom'  => 'required|string',
        ]);
        $this->validateMeetingEndAfterStart($validator);
        $val = $validator->validate();

        $minute = MeetingMinute::create(array_merge($val, [
            'created_by' => Auth::id(),
            'updated_by' => Auth::id(),
        ]));
        return response()->json([
            'success' => true,
            'message' => 'Minutes created.',
            'minute_id' => $minute->id,
        ]);
        // return redirect()->route('minutes.edit', $minute)
        //                  ->with('success', 'Minutes created.');
    }

    /* ---------- UPDATE ---------- */
    public function update(Request $request,  $id)
    {
        $minute = MeetingMinute::findOrFail($id);
        // $this->authorize('update', $minute);

        $validator = Validator::make($request->all(), [
            'client_id'         => 'required|exists:clients,id',
            'meeting_date'      => 'required|date',
            'meeting_time'      => 'required|date_format:H:i',
            'meeting_end_date'  => 'required|date',
            'meeting_end_time'  => 'required|date_format:H:i',
            'notes'             => 'nullable|string',
            'raw_minutes'       => 'required|string',
            'professional_mom'  => 'required|string',
        ]);
        $this->validateMeetingEndAfterStart($validator);
        $val = $validator->validate();

        try {
        $minute->update(array_merge($val, [
            'updated_by' => Auth::id(),
        ]));

        return redirect()->back()->with('success', 'Minutes updated.');

        } catch (Exception $e) {

            return redirect()->back()->withErrors(['error' => 'Error updating minutes.']);
        }
    }

       /**
     * Generates professional meeting minutes using the Gemini API.
     * This method is an API endpoint called via fetch from the React component.
     */
  public function generateProfessional(Request $request): JsonResponse
    {
        $request->validate([
            'raw_minutes' => 'required|string|min:20',
            'client_name' => 'nullable|string',
            'meeting_date' => 'nullable|string',
            'meeting_time' => 'nullable|string',
        ]);

        $rawMinutes = $request->input('raw_minutes');
        $clientName = $request->input('client_name');
        $meetingDate = $request->input('meeting_date');

        $systemInstruction =
            "You are a calm, human project-assistant. ".
            "Your only task is to take the provided RAW NOTES and turn them into easy-to-read, professional, and well-phrased meeting minutes. ".
            "Use short, natural sentences and everyday words. ".
            "DO NOT add any headings, lists, or structural elements like 'Attendees', 'Discussion', or 'Action Items'. ".
            "Return ONLY the clean, formatted body text. Maintain original line breaks/paragraphs where appropriate.";

        $context = "";
        if ($clientName || $meetingDate) {
            $context .= "The notes are for client $clientName from a meeting on $meetingDate. ";
        }

        $combinedPrompt = $systemInstruction . PHP_EOL . PHP_EOL
                        . "--- CONTEXT ---" . PHP_EOL . $context . PHP_EOL
                        . "--- RAW NOTES TO PROCESS ---" . PHP_EOL . $rawMinutes;


        try {
            $response = Gemini::generativeModel('gemini-2.5-flash')
                            ->generateContent($combinedPrompt);

            $generatedText = $response->text();
            return response()->json([
                'success' => true,
                'professional_minutes' => $generatedText,
            ]);

        } catch (\Exception $e) {
            Log::error("Gemini API Error: " . $e->getMessage());

            return response()->json([
                'success' => false,
                'message' => 'API Generation Failed. Please check your API key and confirm GEMINI_TIMEOUT in .env is set to a number.',
                'error' => $e->getMessage(),
            ], 500);
        }
    }
}