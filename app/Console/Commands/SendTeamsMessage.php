<?php

namespace App\Services;

use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;

class TeamsService
{
    /**
     * Send a DM with a dynamic Adaptive Card based on notification type.
     */
    public function sendNotification(string $email, string $type, array $data = [])
    {
        $token = $this->getGraphToken();
        if (!$token) {
            Log::error("TeamsService: Failed to retrieve Graph Token.");
            return false;
        }

        // 1. Get User ID
        $userReq = Http::withToken($token)->get("https://graph.microsoft.com/v1.0/users/{$email}");

        if ($userReq->failed()) {
            Log::error("TeamsService: User not found - {$email}");
            return false;
        }
        $userId = $userReq->json()['id'];

        // 2. Get or Create Chat ID
        // Note: Graph API requires the Bot's App ID (from Azure Portal) to create a chat
        $botAppId = config('services.microsoft.teams_app_id');

        $chatId = $this->getChatId($token, $userId, $botAppId);
        if (!$chatId) return false;

        // 3. Generate Card based on Type
        $card = $this->generateAdaptiveCard($type, $data);

        // 4. Send Message
        $payload = [
            'body' => [
                'contentType' => 'html',
                'content' => '<attachment id="1"></attachment>'
            ],
            'attachments' => [[
                'id' => '1',
                'contentType' => 'application/vnd.microsoft.card.adaptive',
                'content' => json_encode($card)
            ]]
        ];

        $response = Http::withToken($token)->post("https://graph.microsoft.com/v1.0/chats/{$chatId}/messages", $payload);

        if ($response->failed()) {
            Log::error("TeamsService: Failed to send message to {$email}. Error: " . $response->body());
            return false;
        }

        return true;
    }

    private function getChatId($token, $userId, $botAppId)
    {
        // Try to create the chat. If it exists, Graph API usually returns the existing one or an error we can handle.
        $chatReq = Http::withToken($token)->post("https://graph.microsoft.com/v1.0/chats", [
            'chatType' => 'oneOnOne',
            'members' => [
                [
                    '@odata.type' => '#microsoft.graph.aadUserConversationMember',
                    'roles' => ['owner'],
                    'user@odata.bind' => "https://graph.microsoft.com/v1.0/users('{$userId}')"
                ],
                [
                    '@odata.type' => '#microsoft.graph.aadAppConversationMember',
                    'roles' => ['owner'],
                    'user@odata.bind' => "https://graph.microsoft.com/v1.0/appCatalogs/teamsApps('{$botAppId}')"
                ]
            ]
        ]);

        if ($chatReq->successful()) {
            return $chatReq->json()['id'];
        }

        // Handle cases where chat might already exist or permission issues
        Log::error("TeamsService: Failed to create/get chat. " . $chatReq->body());
        return null;
    }

    private function getGraphToken()
    {
        return Cache::remember('graph_token', 3000, function () {
            $response = Http::asForm()->post("https://login.microsoftonline.com/" . config('services.microsoft.tenant_id') . "/oauth2/v2.0/token", [
                'client_id' => config('services.microsoft.client_id'),
                'client_secret' => config('services.microsoft.client_secret'),
                'scope' => 'https://graph.microsoft.com/.default',
                'grant_type' => 'client_credentials',
            ]);
            return $response->json()['access_token'] ?? null;
        });
    }

    /**
     * Factory method to build JSON cards dynamically
     */
    private function generateAdaptiveCard($type, $data)
    {
        $baseCard = [
            'type' => 'AdaptiveCard',
            '$schema' => 'http://adaptivecards.io/schemas/adaptive-card.json',
            'version' => '1.4',
            'body' => []
        ];

        if ($type === 'NO_TASK_IN_PROGRESS') {
            $baseCard['body'] = [
                ['type' => 'TextBlock', 'size' => 'Medium', 'weight' => 'Bolder', 'text' => '⚠️ Action Required: No Task Started'],
                ['type' => 'TextBlock', 'text' => "Hi {$data['name']}, you are logged in but have no active tasks running.", 'wrap' => true],
                ['type' => 'ActionSet', 'actions' => [
                    ['type' => 'Action.OpenUrl', 'title' => 'Go to Dashboard', 'url' => 'https://your-erp.com/dashboard']
                ]]
            ];
        }
        elseif ($type === 'PENDING_REVIEW') {
            $baseCard['body'] = [
                ['type' => 'TextBlock', 'size' => 'Medium', 'weight' => 'Bolder', 'text' => '📝 Review Required'],
                ['type' => 'TextBlock', 'text' => "You have {$data['count']} tasks waiting for review.", 'wrap' => true],
                ['type' => 'FactSet', 'facts' => [
                    ['title' => 'Ticket IDs:', 'value' => implode(', ', $data['ticket_ids'])]
                ]],
                ['type' => 'ActionSet', 'actions' => [
                    ['type' => 'Action.OpenUrl', 'title' => 'Review Now', 'url' => 'https://your-erp.com/reviews']
                ]]
            ];
        }

        return $baseCard;
    }
}