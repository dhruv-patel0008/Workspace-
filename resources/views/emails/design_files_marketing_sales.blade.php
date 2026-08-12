<?php
$surveyUrl = 'https://forms.cloud.microsoft/Pages/ResponsePage.aspx?id=oRC5f922_E20t_L4OTsAJKXyOtV7l-NHumk7rUHpL6NUOUtHM0xRQkRSQU01S0pCOEJXQTdPVVdYNyQlQCN0PWcu' ?? '#';
?>
<!DOCTYPE html>
<html lang="en">

<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="color-scheme" content="light">
    <meta name="supported-color-schemes" content="light">
    <style>
    :root {
        color-scheme: light;
        supported-color-schemes: light;
    }

    body,
    table,
    td {
        -webkit-text-size-adjust: 100%;
        -ms-text-size-adjust: 100%;
    }

    .email-container {
        width: 100%;
        max-width: 400px;
    }

    [data-ogsc] .email-bg,
    [data-ogsb] .email-bg {
        background-color: #f5f5f5 !important;
    }

    [data-ogsc] .hero-heading,
    [data-ogsc] .hero-copy {
        color: #ffffff !important;
    }

    [data-ogsc] .hero-accent {
        color: #fec001 !important;
    }

    [data-ogsc] .footer-bg,
    [data-ogsb] .footer-bg {
        background-color: #ffffff !important;
    }

    [data-ogsc] .footer-text {
        color: #000000 !important;
    }
    </style>
    <title>Brainbean - Marketing & Sales Feedback Survey</title>
</head>

<body style="margin:0;padding:0;background-color:#f5f5f5;">
    <div
        style="display:none;font-size:1px;line-height:1px;max-height:0;max-width:0;opacity:0;overflow:hidden;mso-hide:all;color:#f5f5f5;">
        &zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;
    </div>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" class="email-bg"
        style="background-color:#f5f5f5;">
        <tr>
            <td align="center" style="padding:0;">
                <!-- Fixed single-column container -->
                <table role="presentation" width="400" cellpadding="0" cellspacing="0" border="0"
                    class="email-container" style="width:100%;max-width:400px;">

                    <!-- HERO / GRADIENT SECTION -->
                    <tr>
                        <td align="center" bgcolor="#1e293b" class="hero-bg"
                            style="background-color:#1e293b;background-image:linear-gradient(180deg, rgba(15,23,42,1) 0%, rgba(64,108,218,1) 50%, rgba(30,41,59,1) 95%);padding:24px 24px 0 24px;">

                            <img src="{{ asset('email-assets/logo-1.png') }}" width="200" height="58"
                                alt="Brainbean Logo" style="display:block;margin:0 auto;border:0;outline:none;" />

                            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                                <tr>
                                    <td align="center" style="padding-top:24px;">
                                        <h1 class="hero-heading"
                                            style="margin:0;font-family:'Inter',Helvetica,Arial,sans-serif;font-size:24px;font-weight:600;line-height:1.2;color:#ffffff;">
                                            Are we Meeting your<br />
                                            <span class="hero-accent" style="color:#fec001;">Expectations?</span>
                                        </h1>
                                        <p class="hero-copy"
                                            style="margin:12px auto 0 auto;max-width:340px;font-family:'Inter',Helvetica,Arial,sans-serif;font-size:14px;font-weight:500;line-height:1.5;color:#ffffff;">
                                            We'd appreciate your feedback on <br />our Marketing & Sales Department.
                                        </p>
                                    </td>
                                </tr>
                                <tr>
                                    <td align="center" style="padding-top:24px;">
                                        <table role="presentation" cellpadding="0" cellspacing="0" border="0">
                                            <tr>
                                                <td bgcolor="#fec001"
                                                    style="background-color:#fec001;border-radius:49px;padding:16px 32px;">
                                                    <a href="{{ $surveyUrl ?? '#' }}"
                                                        style="font-family:'Inter',Helvetica,Arial,sans-serif;font-size:18px;font-weight:bold;color:#000000;text-decoration:none;white-space:nowrap;">
                                                        <img src="{{ asset('email-assets/ion-rocket-sharp.png') }}"
                                                            width="22" height="22" alt="" align="absmiddle"
                                                            style="border:0;margin-right:8px;" />Take Quick
                                                        Survey
                                                    </a>
                                                </td>
                                            </tr>
                                        </table>
                                    </td>
                                </tr>
                                <tr>
                                    <td align="center" style="padding-top:20px;">
                                        <img src="{{ asset('email-assets/illustration-marketing-sales.png') }}"
                                            width="260" alt="Marketing & Sales feedback survey illustration"
                                            style="display:block;width:100%;max-width:260px;height:auto;border:0;" />
                                    </td>
                                </tr>
                            </table>
                        </td>
                    </tr>

                    <!-- FOOTER SECTION -->
                    <tr>
                        <td align="center" bgcolor="#ffffff" class="footer-bg"
                            style="background-color:#ffffff;padding:12px 16px 10px 16px;">
                            <table role="presentation" cellpadding="0" cellspacing="0" border="0">
                                <tr>
                                    <td align="center" style="padding:0 8px;">
                                        <img src="{{ asset('email-assets/ic-baseline-email.png') }}" width="14"
                                            height="14" alt="" align="absmiddle" style="border:0;margin-right:4px;" />
                                        <a href="mailto:info@brainbean.us" class="footer-text"
                                            style="font-family:'Inter',Helvetica,Arial,sans-serif;font-size:11px;font-weight:500;color:#000000;text-decoration:underline;">info@brainbean.us</a>
                                    </td>
                                    <td align="center" style="padding:0 8px;">
                                        <a href="tel:+19173022646"
                                            style="text-decoration:none;color:#1a1a1a;font-family:'Inter',Helvetica,Arial,sans-serif;font-size:11px;font-weight:500;">
                                            <img src="{{ asset('email-assets/material-symbols-call.png') }}" width="14"
                                                height="14" alt="" align="absmiddle"
                                                style="border:0;margin-right:4px;vertical-align:middle;" />
                                            <span>+1 (917) 302 2646</span>
                                        </a>
                                    </td>
                                </tr>
                            </table>

                            <table role="presentation" cellpadding="0" cellspacing="0" border="0"
                                style="margin-top:6px;">
                                <tr>
                                    <td align="center">
                                        <img src="{{ asset('email-assets/mdi-location.png') }}" width="14" height="14"
                                            alt="" align="absmiddle" style="border:0;margin-right:4px;" />
                                        <a href="https://brainbean.us/" target="_blank" class="footer-text"
                                            style="font-family:'Inter',Helvetica,Arial,sans-serif;font-size:11px;font-weight:500;color:#000000;text-decoration:underline;">https://brainbean.us/</a>
                                    </td>
                                </tr>
                            </table>

                            <table role="presentation" cellpadding="0" cellspacing="0" border="0"
                                style="margin-top:8px;">
                                <tr>
                                    <td style="padding:0 5px;">
                                        <a href="https://www.instagram.com/brainbean.us" target="_blank">
                                            <img src="{{ asset('email-assets/icon-instagram.png') }}" width="16"
                                                height="16" alt="Instagram" style="border:0;display:block;" />
                                        </a>
                                    </td>
                                    <td style="padding:0 5px;">
                                        <a href="https://www.facebook.com/BrainBeanTechnolabs" target="_blank">
                                            <img src="{{ asset('email-assets/icon-facebook.png') }}" width="16"
                                                height="16" alt="Facebook" style="border:0;display:block;" />
                                        </a>
                                    </td>
                                    <td style="padding:0 5px;">
                                        <a href="https://www.linkedin.com/company/brain-bean-technolabs/"
                                            target="_blank">
                                            <img src="{{ asset('email-assets/icon-linkedin.png') }}" width="16"
                                                height="16" alt="LinkedIn" style="border:0;display:block;" />
                                        </a>
                                    </td>
                                </tr>
                            </table>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>

</html>
