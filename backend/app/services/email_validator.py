import re
import smtplib
import socket
import time
from dataclasses import dataclass

import dns.resolver
from email_validator import EmailNotValidError, validate_email

from app.core.config import settings
from app.models.removed_lead import RemovalReason
from app.schemas.template import FilterConfig, FilterSteps

EMAIL_REGEX = re.compile(r"^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$")

JUNK_WORDS = frozenset(
    {
        "test",
        "new",
        "example",
        "sample",
        "demo",
        "temp",
        "fake",
        "none",
        "null",
        "admin",
        "info",
        "noreply",
        "no-reply",
    }
)

SEQUENTIAL_PATTERNS = (
    re.compile(r"^123"),
    re.compile(r"^abc"),
    re.compile(r"^qwerty"),
)

REPEATED_CHAR_PATTERN = re.compile(r"^([a-z])\1{2,}", re.IGNORECASE)

_last_smtp_check_at = 0.0


@dataclass
class ValidationResult:
    valid: bool
    reason: RemovalReason | None = None
    smtp_unverified: bool = False


def check_syntax(email: str, config: FilterConfig | None = None) -> ValidationResult:
    normalized = email.strip()
    if not EMAIL_REGEX.match(normalized):
        return ValidationResult(valid=False, reason=RemovalReason.INVALID_SYNTAX)

    try:
        validate_email(normalized, check_deliverability=False)
    except EmailNotValidError:
        return ValidationResult(valid=False, reason=RemovalReason.INVALID_SYNTAX)

    return ValidationResult(valid=True)


def check_gmail_only(email: str, config: FilterConfig | None = None) -> ValidationResult:
    config = config or FilterConfig()
    local, _, domain = email.strip().lower().partition("@")
    if not local:
        return ValidationResult(valid=False, reason=RemovalReason.NON_GMAIL)

    blacklist = {d.lower() for d in config.domain_blacklist}
    if domain in blacklist:
        return ValidationResult(valid=False, reason=RemovalReason.NON_GMAIL)

    whitelist = [d.lower() for d in config.domain_whitelist]
    if whitelist:
        if domain not in whitelist:
            return ValidationResult(valid=False, reason=RemovalReason.NON_GMAIL)
        return ValidationResult(valid=True)

    if domain != "gmail.com":
        return ValidationResult(valid=False, reason=RemovalReason.NON_GMAIL)
    return ValidationResult(valid=True)


def check_junk_pattern(
    email: str,
    config: FilterConfig | None = None,
    global_junk_words: frozenset[str] | None = None,
) -> ValidationResult:
    config = config or FilterConfig()
    local = email.strip().split("@")[0].lower()
    base_words = global_junk_words if global_junk_words is not None else JUNK_WORDS
    junk_words = base_words | {w.lower() for w in config.custom_junk_patterns}

    if len(local) < 3 or len(local) > 30:
        return ValidationResult(valid=False, reason=RemovalReason.JUNK_PATTERN)

    if REPEATED_CHAR_PATTERN.match(local):
        return ValidationResult(valid=False, reason=RemovalReason.JUNK_PATTERN)

    for word in junk_words:
        if word in local:
            return ValidationResult(valid=False, reason=RemovalReason.JUNK_PATTERN)

    for pattern in SEQUENTIAL_PATTERNS:
        if pattern.match(local):
            return ValidationResult(valid=False, reason=RemovalReason.JUNK_PATTERN)

    return ValidationResult(valid=True)


def _rate_limit_smtp() -> None:
    global _last_smtp_check_at
    elapsed = time.monotonic() - _last_smtp_check_at
    if elapsed < settings.SMTP_RATE_LIMIT_SEC:
        time.sleep(settings.SMTP_RATE_LIMIT_SEC - elapsed)
    _last_smtp_check_at = time.monotonic()


def verify_mx_smtp(email: str, config: FilterConfig | None = None) -> ValidationResult:
    normalized = email.strip().lower()
    domain = normalized.split("@")[1]

    try:
        mx_records = dns.resolver.resolve(domain, "MX", lifetime=settings.SMTP_TIMEOUT_SEC)
        mx_host = str(mx_records[0].exchange).rstrip(".")
    except (
        dns.resolver.NXDOMAIN,
        dns.resolver.NoAnswer,
        dns.resolver.NoNameservers,
        dns.resolver.NoResolverConfiguration,
        dns.exception.Timeout,
        socket.timeout,
    ):
        return ValidationResult(valid=True, smtp_unverified=True)

    _rate_limit_smtp()

    try:
        with smtplib.SMTP(timeout=settings.SMTP_TIMEOUT_SEC) as smtp:
            smtp.connect(mx_host)
            smtp.helo("tablefix.local")
            smtp.mail("verify@tablefix.local")
            code, _ = smtp.rcpt(normalized)
            if code not in (250, 251):
                return ValidationResult(valid=False, reason=RemovalReason.SMTP_FAILED)
    except (
        OSError,
        smtplib.SMTPException,
        socket.timeout,
        dns.exception.Timeout,
    ):
        return ValidationResult(valid=True, smtp_unverified=True)

    return ValidationResult(valid=True)


def validate_email_pipeline(
    email: str,
    config: FilterConfig | None = None,
) -> ValidationResult:
    config = config or FilterConfig()
    steps = config.steps

    if steps.syntax:
        result = check_syntax(email, config)
        if not result.valid:
            return result

    if steps.gmail_only:
        result = check_gmail_only(email, config)
        if not result.valid:
            return result

    if steps.junk_pattern:
        result = check_junk_pattern(email, config)
        if not result.valid:
            return result

    if steps.smtp:
        smtp_result = verify_mx_smtp(email, config)
        if not smtp_result.valid:
            return smtp_result
        return ValidationResult(valid=True, smtp_unverified=smtp_result.smtp_unverified)

    return ValidationResult(valid=True)


def build_checkers(
    steps: FilterSteps,
    config: FilterConfig,
    global_junk_words: frozenset[str] | None = None,
) -> list:
    checkers = []
    if steps.syntax:
        checkers.append(lambda email, c=config: check_syntax(email, c))
    if steps.gmail_only:
        checkers.append(lambda email, c=config: check_gmail_only(email, c))
    if steps.junk_pattern:
        checkers.append(
            lambda email, c=config, gw=global_junk_words: check_junk_pattern(email, c, gw)
        )
    return checkers
