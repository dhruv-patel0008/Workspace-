<?php

namespace App\Http\Controllers;

use App\Models\Client;
use App\Models\User;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\JsonResponse;
use App\Mail\MinuteShared;
use Illuminate\Support\Facades\Mail;
use App\Models\MeetingMinute;
use Illuminate\Support\Facades\Log;

class UtilityController extends Controller
{
    public function userAndClientsApi(Request $request):JsonResponse
    {
        $q = $request->input('q');

        $c = Client::where('name', 'like', '%' . $q . '%')
            ->orWhere('email', 'like', '%' . $q . '%')
            ->select('id', 'name', 'email')
            ->get()
            ->map(function ($item) {
                $item->type = 'client';
                return $item;
            })
            ->toArray();

        $u = User::active()
            ->where(function ($query) use ($q) {
                $query->where('name', 'like', '%' . $q . '%')
                    ->orWhere('email', 'like', '%' . $q . '%');
            })
            ->select('id', 'name', 'email')
            ->get()
            ->map(function ($item) {
                $item->type = 'user';
                return $item;
            })
            ->toArray();

        $search = array_merge($c, $u);

        return response()->json([
            'data' => $search
        ]);

    }

     public function sendEmail(Request $request, $id)
    {
        $minute = MeetingMinute::findOrFail($id);

        $validated = $request->validate([
            'recipients' => 'required|array|min:1',
            'recipients.*.email' => 'required|email',
            'recipients.*.name' => 'nullable|string',
            'subject' => 'required|string|max:255',
            'body' => 'required|string',
        ]);

        foreach ($validated['recipients'] as $recipient) {
            try {
                Mail::to($recipient['email'])
                    ->send(new MinuteShared(
                        $validated['subject'],
                        $validated['body'],
                        $minute,
                        $recipient['name'] ?? null
                    ));
            } catch (\Exception $e) {
                Log::error("Failed to queue minute email to {$recipient['email']}: " . $e->getMessage());
            }
        }

        return back()->with('success', 'Email queued successfully!');
    }
}
