<?php
$surveyUrl = 'https://forms.cloud.microsoft/Pages/ResponsePage.aspx?id=oRC5f922_E20t_L4OTsAJKXyOtV7l-NHumk7rUHpL6NURUs1MklMNDJFQ1dHRUtOVkNDQVk2OEozMCQlQCN0PWcu' ?? '#';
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

    [data-ogsc] .hero-bg,
    [data-ogsb] .hero-bg {
        background-color: #1e293b !important;
        background-image: linear-gradient(180deg, rgba(15, 23, 42, 1) 0%, rgba(64, 108, 218, 1) 50%, rgba(30, 41, 59, 1) 95%) !important;
    }

    [data-ogsc] .hero-heading,
    [data-ogsc] .hero-copy {
        color: #ffffff !important;
    }

    [data-ogsc] .hero-accent {
        color: #fec001 !important;
    }

    [data-ogsc] .cta-bg,
    [data-ogsb] .cta-bg {
        background-color: #fec001 !important;
    }

    [data-ogsc] .cta-text {
        color: #000000 !important;
    }

    [data-ogsc] .footer-bg,
    [data-ogsb] .footer-bg {
        background-color: #fefefe !important;
    }

    [data-ogsc] .footer-text {
        color: #1a1a1a !important;
    }
    </style>
    <title>Brainbean - Website Feedback Survey</title>
</head>

<body bgcolor="#f5f5f5" style="margin:0;padding:0;background-color:#f5f5f5;">
    <div
        style="display:none;font-size:1px;line-height:1px;max-height:0;max-width:0;opacity:0;overflow:hidden;mso-hide:all;color:#f5f5f5;">
        &zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;
    </div>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#f5f5f5"
        class="email-bg" style="background-color:#f5f5f5;">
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

            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                <tr>

                    <!-- LEFT IMAGE - EXPECTATIONS -->
                    <td width="50%" valign="top" align="center" style="padding:0 5px;">
                        <a href="{{ $surveyUrl ?? '#' }}" target="_blank" style="text-decoration:none;">
                            <img
                                src="{{ asset('email-assets/expectations.png') }}"
                                width="100%"
                                alt="Expectations"
                                style="display:block;width:100%;max-width:302px;height:auto;border:0;outline:none;"
                            />
                        </a>
                    </td>

                    <!-- RIGHT IMAGE - TAKE QUICK SURVEY -->
                    <td width="50%" valign="top" align="center" style="padding:0 5px;">
                        <a href="{{ $surveyUrl ?? '#' }}" target="_blank" style="text-decoration:none;">
                            <img
                                src="{{ asset('email-assets/take-quick-survey.png') }}"
                                width="100%"
                                alt="Take Quick Survey"
                                style="display:block;width:100%;max-width:302px;height:auto;border:0;outline:none;"
                            />
                        </a>
                    </td>

                </tr>
            </table>

        </td>
    </tr>
</table>
                        </td>
                    </tr>

                    <!-- FOOTER SECTION -->
                    <tr>
                        <td align="center" bgcolor="#fefefe" class="footer-bg"
                            style="background-color:#fefefe;padding:12px 16px 10px 16px;">
                            <table role="presentation" cellpadding="0" cellspacing="0" border="0">
                                <tr>
                                    <td align="center" style="padding:0 8px;">
                                        <img src="{{ asset('email-assets/ic-baseline-email.png') }}" width="14"
                                            height="14" alt="" align="absmiddle" style="border:0;margin-right:4px;" />
                                        <a href="mailto:info@brainbean.us" class="footer-text"
                                            style="font-family:'Inter',Helvetica,Arial,sans-serif;font-size:11px;font-weight:500;color:#1a1a1a;text-decoration:underline;">info@brainbean.us</a>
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
                                            style="font-family:'Inter',Helvetica,Arial,sans-serif;font-size:11px;font-weight:500;color:#1a1a1a;text-decoration:underline;">https://brainbean.us/</a>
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
