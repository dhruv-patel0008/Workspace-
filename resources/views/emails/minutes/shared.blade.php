<!DOCTYPE html>
<html>

<head>
    <meta charset="utf-8">
    <title>{{ $emailSubject }}</title>
    <style>
    body {
        font-family: Arial, sans-serif;
        line-height: 1.6;
        color: #333;
    }

    .container {
        max-width: 600px;
        margin: 0 auto;
        padding: 20px;
    }

    .footer {
        margin-top: 30px;
        font-size: 12px;
        color: #777;
        border-top: 1px solid #eee;
        padding-top: 10px;
    }

    /* Basic TipTap/ProseMirror styles */
    h1,
    h2,
    h3 {
        color: #111;
    }

    blockquote {
        border-left: 3px solid #ccc;
        padding-left: 10px;
        color: #555;
    }

    ul,
    ol {
        padding-left: 20px;
    }
    </style>
</head>

<body>
    <div class="container">
        @if($name)
        <p>Dear {{ $name }},</p>
        @else
        <p>Hello,</p>
        @endif

        {{-- Output the TipTap HTML safely --}}
        <div class="content">
            {!! $body !!}
        </div>

        <div class="footer">
            <p>
                Sent via {{ config('app.name') }}<br>
                Regarding Meeting on {{ \Carbon\Carbon::parse($minute->meeting_date)->format('M d, Y') }}
            </p>
        </div>
    </div>
</body>

</html>
