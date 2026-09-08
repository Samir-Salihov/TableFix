import base64
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText

from google.auth.transport.requests import Request
from google.oauth2.credentials import Credentials
from google_auth_oauthlib.flow import Flow
from googleapiclient.discovery import build

from app.core.config import settings
from app.core.security import decrypt_secret, encrypt_secret

GMAIL_SCOPES = [
    "https://www.googleapis.com/auth/gmail.send",
    "https://www.googleapis.com/auth/gmail.compose",
    "https://www.googleapis.com/auth/gmail.modify",
]


class GmailNotConfiguredError(Exception):
    pass


class GmailNotConnectedError(Exception):
    pass


def _ensure_google_config() -> None:
    if not settings.GOOGLE_CLIENT_ID or not settings.GOOGLE_CLIENT_SECRET:
        raise GmailNotConfiguredError("Google OAuth is not configured")


def create_oauth_flow(state: str) -> Flow:
    _ensure_google_config()
    client_config = {
        "web": {
            "client_id": settings.GOOGLE_CLIENT_ID,
            "client_secret": settings.GOOGLE_CLIENT_SECRET,
            "auth_uri": "https://accounts.google.com/o/oauth2/auth",
            "token_uri": "https://oauth2.googleapis.com/token",
            "redirect_uris": [settings.GOOGLE_REDIRECT_URI],
        }
    }
    flow = Flow.from_client_config(
        client_config,
        scopes=GMAIL_SCOPES,
        redirect_uri=settings.GOOGLE_REDIRECT_URI,
        autogenerate_code_verifier=False,
    )
    flow.state = state
    return flow


def get_authorization_url(assignee_id: str) -> str:
    flow = create_oauth_flow(state=assignee_id)
    authorization_url, _ = flow.authorization_url(
        access_type="offline",
        prompt="consent",
        state=assignee_id,
    )
    return authorization_url


def exchange_code_for_tokens(code: str) -> str:
    flow = create_oauth_flow(state="")
    flow.fetch_token(code=code)
    credentials = flow.credentials
    if not credentials.refresh_token:
        raise GmailNotConnectedError("No refresh token received from Google")
    return encrypt_secret(credentials.refresh_token)


def _build_credentials(refresh_token_enc: str) -> Credentials:
    refresh_token = decrypt_secret(refresh_token_enc)
    credentials = Credentials(
        token=None,
        refresh_token=refresh_token,
        token_uri="https://oauth2.googleapis.com/token",
        client_id=settings.GOOGLE_CLIENT_ID,
        client_secret=settings.GOOGLE_CLIENT_SECRET,
        scopes=GMAIL_SCOPES,
    )
    credentials.refresh(Request())
    return credentials


def _build_mime_message(
    sender_email: str,
    subject: str,
    body_html: str,
    body_text: str,
    bcc_emails: list[str],
) -> str:
    message = MIMEMultipart("alternative")
    message["to"] = sender_email
    message["from"] = sender_email
    message["subject"] = subject
    if bcc_emails:
        message["bcc"] = ", ".join(bcc_emails)
    message.attach(MIMEText(body_text, "plain", "utf-8"))
    message.attach(MIMEText(body_html, "html", "utf-8"))
    return base64.urlsafe_b64encode(message.as_bytes()).decode("utf-8")


def create_gmail_draft(
    refresh_token_enc: str,
    sender_email: str,
    subject: str,
    body_html: str,
    body_text: str,
    bcc_emails: list[str] | None = None,
) -> str:
    _ensure_google_config()
    credentials = _build_credentials(refresh_token_enc)
    service = build("gmail", "v1", credentials=credentials, cache_discovery=False)
    raw = _build_mime_message(
        sender_email,
        subject,
        body_html,
        body_text,
        bcc_emails or [],
    )
    draft = (
        service.users()
        .drafts()
        .create(userId="me", body={"message": {"raw": raw}})
        .execute()
    )
    return str(draft.get("id", ""))


def send_gmail_bcc(
    refresh_token_enc: str,
    sender_email: str,
    subject: str,
    body_html: str,
    body_text: str,
    bcc_emails: list[str],
) -> str:
    _ensure_google_config()
    credentials = _build_credentials(refresh_token_enc)
    service = build("gmail", "v1", credentials=credentials, cache_discovery=False)
    raw = _build_mime_message(sender_email, subject, body_html, body_text, bcc_emails)
    sent = (
        service.users()
        .messages()
        .send(userId="me", body={"raw": raw})
        .execute()
    )
    return str(sent.get("id", ""))
