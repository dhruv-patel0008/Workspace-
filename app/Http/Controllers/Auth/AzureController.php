<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Laravel\Socialite\Facades\Socialite;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Log;
use App\Models\User;
use App\Services\MicrosoftService;

class AzureController extends Controller
{
    protected $microsoftService;

    public function __construct(MicrosoftService $microsoftService)
    {
        $this->microsoftService = $microsoftService;
    }

    public function redirectToProvider(Request $request)
    {
        if (Auth::check()) {
            if (!empty(Auth::user()->microsoft_id)) {
                return redirect()->route('dashboard');
            }
            session(['microsoft_oauth_intent' => 'link']);
        } else {
            session()->forget('microsoft_oauth_intent');
        }

        return Socialite::driver('microsoft')
            ->scopes(config('services.microsoft.scopes'))
            ->redirectUrl(config('services.microsoft.redirect'))
            ->with(['prompt' => 'select_account'])
            ->redirect();
    }

    public function handleProviderCallback(Request $request)
    {
        try {
            $socialUser = Socialite::driver('microsoft')
                ->scopes(config('services.microsoft.scopes'))
                ->redirectUrl(config('services.microsoft.redirect'))
                ->user();

            $msId = $socialUser->getId();
            $email = $socialUser->getEmail();
            $name = $socialUser->getName() ?? $socialUser->getNickname() ?? $email;

            if (Auth::check()) {
                $user = Auth::user();
                $existing = User::where('microsoft_id', $msId)->where('id', '!=', $user->id)->first();
                if ($existing) return redirect()->back()->withErrors(['microsoft' => 'This Microsoft account is already linked to another user.']);
                $user->update([
                    'microsoft_id' => $msId,
                    'ms_access_token' => $socialUser->token,
                    'ms_refresh_token' => $socialUser->refreshToken,
                    'ms_expires_at' => now()->addSeconds($socialUser->expiresIn - 60),
                ]);
                return redirect()->back()->with('status', 'Microsoft account linked successfully.');
            }

            $user = User::where('microsoft_id', $msId)->orWhere('email', $email)->first();
            if (!$user) {
                return redirect()->route('login')->withErrors(['microsoft' => 'Microsoft login failed. Account does\'nt exist.']);
            }

            $user->update([
                'microsoft_id' => $msId,
                'ms_access_token' => $socialUser->token,
                'ms_refresh_token' => $socialUser->refreshToken,
                'ms_expires_at' => now()->addSeconds($socialUser->expiresIn - 60),
            ]);

            Auth::login($user, true);
            return redirect()->intended('/dashboard')->with('status', 'Signed in with Microsoft.');
        } catch (\Throwable $e) {
            Log::error('Microsoft OAuth callback error: ' . $e->getMessage(), ['exception' => $e]);
            return redirect()->route('login')->withErrors(['microsoft' => 'Microsoft login failed. Please try again.']);
        }
    }

    public function unlinkProvider()
    {
        if (!Auth::check()) return redirect()->route('login');
        $user = Auth::user();
        $user->update([
            'microsoft_id' => null,
            'ms_access_token' => null,
            'ms_refresh_token' => null,
            'ms_expires_at' => null,
        ]);
        return redirect()->back()->with('status', 'Microsoft account unlinked.');
    }
}
