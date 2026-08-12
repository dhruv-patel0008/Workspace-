<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class ConfirmClientSupportMiddleware
{
    public function handle(Request $request, Closure $next)
    {
        $user = Auth::user();

        if (!$user || $user->agree_client_support != 1) {
            return redirect()->route('confirm.client.support');
        }

        return $next($request);
    }
}
