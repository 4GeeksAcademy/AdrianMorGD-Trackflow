"""E-mail delivery through the Resend API."""

from __future__ import annotations

import os

from dotenv import load_dotenv

load_dotenv()

RESEND_API_KEY = os.getenv("RESEND_API_KEY")
RESEND_FROM_ADDRESS = os.getenv(
  "RESEND_FROM_ADDRESS", "TrackFlow <onboarding@resend.dev>"
)
FRONTEND_URL = (
  os.getenv("FRONTEND_URL")
  or os.getenv("NEXT_PUBLIC_APP_URL")
  or "http://localhost:3000"
)


def send_password_reset_email(email_to: str, reset_token: str) -> None:
    """Send a password-reset e-mail asynchronously.

    This is intentionally *not* async so that the endpoint can
    return a 200 response before the SMTP/API call completes in
    the real world; for this initial synchronous version we call
    it in-line but the user experience is the same: the response
    is always the same regardless of whether the e-mail exists.
    """
    if not RESEND_API_KEY:
        raise RuntimeError(
            "RESEND_API_KEY is not configured — cannot send e-mails."
        )

    reset_url = f"{FRONTEND_URL}/reset-password?token={reset_token}"

    import resend  # noqa: PLC0415 — imported here to keep the module optional in tests

    resend.api_key = RESEND_API_KEY

    params: resend.Emails.SendParams = {
        "from": RESEND_FROM_ADDRESS,
        "to": [email_to],
        "subject": "Reset your TrackFlow password",
        "html": _reset_email_body(reset_url),
    }
    resend.Emails.send(params)  # type: ignore[call-overload]


def _reset_email_body(reset_url: str) -> str:
    """Return an HTML e-mail body with a reset link.

    The template uses inline styles, a centred single-column
    layout and responsive spacing so it renders well on mobile
    screens and across the major e-mail clients (Gmail, Outlook,
    Apple Mail).
    """
    return f"""\
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="margin:0;padding:0;background-color:#f4f4f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI','Roboto','Helvetica Neue',Arial,sans-serif;font-size:16px;line-height:1.6;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f4f5;">
<tr><td align="center" style="padding:24px 16px;">
  <!--[if mso]><table role="presentation" width="560"><tr><td><![endif]-->
  <table role="presentation" width="100%" style="max-width:560px;" cellpadding="0" cellspacing="0">
    <tr>
      <td style="background-color:#ffffff;border-radius:8px;padding:32px 24px;text-align:left;">
        <h1 style="font-size:22px;font-weight:600;margin:0 0 16px;color:#111827;">TrackFlow — Password Reset</h1>
        <p style="margin:0 0 16px;color:#374151;">We received a request to reset your password. Click the button below to set a new one. This link <strong>expires in 60 minutes</strong>.</p>
        <!--[if mso]><p style="text-align:center;"><![endif]-->
        <table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 0 16px;">
          <tr>
            <td align="center" style="border-radius:6px;">
              <a href="{reset_url}" target="_blank" style="display:inline-block;background:#2563eb;color:#ffffff;font-size:16px;font-weight:600;padding:14px 32px;border-radius:6px;text-decoration:none;">Reset password</a>
            </td>
          </tr>
        </table>
        <!--[if mso]></p><![endif]-->
        <p style="margin:0;color:#6b7280;font-size:14px;">If you didn’t make this request you can safely ignore this message.</p>
        <hr style="border:none;border-top:1px solid #e5e7eb;margin:24px 0 0;">
        <p style="margin:16px 0 0;color:#9ca3af;font-size:12px;">If the button above doesn’t work, copy and paste this link into your browser:</p>
        <p style="margin:4px 0 0;color:#9ca3af;font-size:12px;word-break:break-all;">{reset_url}</p>
      </td>
    </tr>
    <tr>
      <td align="center" style="padding:16px 0 0;">
        <p style="margin:0;color:#9ca3af;font-size:12px;">TrackFlow &mdash; Operations workspace</p>
      </td>
    </tr>
  </table>
  <!--[if mso]></td></tr></table><![endif]-->
</td></tr>
</table>
</body>
</html>"""