<?php

namespace App\Services;

use App\Models\User;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class MicrosoftService
{
    /**
     * Refresh access token for a user using their refresh token.
     * Returns array (access_token, refresh_token, expires_in) or null on failure.
     */
    public function refreshAccessTokenForUser(User $user): ?array
    {
        if (! $user->ms_refresh_token) {
            Log::warning("No ms_refresh_token for user {$user->id}");
            return null;
        }

        $tenant = config('services.microsoft.tenant') ?: 'common';

        $response = Http::asForm()->post("https://login.microsoftonline.com/{$tenant}/oauth2/v2.0/token", [
            'grant_type' => 'refresh_token',
            'client_id' => config('services.microsoft.client_id'),
            'client_secret' => config('services.microsoft.client_secret'),
            'refresh_token' => $user->ms_refresh_token,
            'scope' => implode(' ', config('services.microsoft.scopes')),
            'redirect_uri' => config('services.microsoft.redirect'),
        ]);

        if ($response->failed()) {
            Log::error("MS refresh failed for user {$user->id}: " . $response->body());
            return null;
        }

        $data = $response->json();

        // update user tokens as needed
        $user->update([
            'ms_access_token' => $data['access_token'] ?? $user->ms_access_token,
            'ms_refresh_token' => $data['refresh_token'] ?? $user->ms_refresh_token,
            'ms_expires_at' => now()->addSeconds(($data['expires_in'] ?? 3599) - 60),
        ]);

        return $data;
    }

    /**
     * Returns a Microsoft Graph client instance for the user (or null if no token).
     * This will refresh the token if expired.
     */
    public function getGraphForUser(User $user) : ?\Microsoft\Graph\Graph
    {
        if (! $user->ms_access_token) {
            return null;
        }

        // If expired (or missing ms_expires_at), refresh
        if (! $user->ms_expires_at || now()->greaterThanOrEqualTo($user->ms_expires_at)) {
            $refreshed = $this->refreshAccessTokenForUser($user);
            if (! $refreshed) {
                return null;
            }
        }

        $token = $user->ms_access_token;
        $graph = new Graph();
        $graph->setAccessToken($token);

        return $graph;
    }
}
