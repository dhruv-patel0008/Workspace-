<?php
namespace App\Services;

use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Cache;
use Carbon\Carbon;

class KekaService
{
    private $baseUrl;
    private $authUrl;
    private $clientId;
    private $clientSecret;
    private $apiKey;

    public function __construct()
    {
        $subdomain = env('KEKA_COMPANY_ID');
        $this->baseUrl = "https://{$subdomain}.keka.com/api/v1";
        $this->authUrl = "https://login.keka.com/connect/token";

        $this->clientId = env('KEKA_CLIENT_ID');
        $this->clientSecret = env('KEKA_CLIENT_SECRET');
        $this->apiKey = env('KEKA_API_KEY');
    }

    /**
     * Get Valid Access Token (Cached for performance)
     */
    public function getAccessToken()
    {

        $response = Http::asForm()->post($this->authUrl, [
            'grant_type' => 'kekaapi',
            'scope' => 'kekaapi',
            'client_id' => $this->clientId,
            'client_secret' => $this->clientSecret,
            'api_key' => $this->apiKey,
        ]);

        if ($response->failed()) {
            throw new \Exception('Keka Auth Failed: ' . $response->body());
        }

        $data = $response->json();
        $token = $data['access_token'];
        $expiresIn = $data['expires_in'] ?? 3600;

        // Cache token for slightly less than expiry time to be safe
        Cache::put('keka_access_token', $token, $expiresIn - 60);

        return $token;
    }

    /**
     * Get Attendance for a specific user for today
     */
    // App\Services\KekaService.php

    public function getDailyAttendanceForAll()
    {
        $token = $this->getAccessToken();

        $today = \Carbon\Carbon::today()->format('Y-m-d');

        $response = Http::withToken($token)
            ->get("{$this->baseUrl}/time/attendance", [
                'includeLogs' => true,
                'from' => $today,
                'to' => $today
            ]);

        if ($response->failed()) {
            \Log::error("Keka API Failed: " . $response->body());
            return [];
        }

        return $response->json()['data'] ?? [];
    }
}