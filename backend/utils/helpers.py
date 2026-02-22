import re
import uuid
from datetime import datetime
from typing import Any, Dict, Optional

def format_datetime(dt: datetime, format_str: str = "%Y-%m-%d %H:%M:%S") -> str:
    """Format a datetime object into a string."""
    return dt.strftime(format_str)

def get_current_timestamp() -> str:
    """Get the current timestamp as a formatted string."""
    return format_datetime(datetime.utcnow())

def generate_uuid() -> str:
    """Generate a unique identifier."""
    return str(uuid.uuid4())

def clean_text(text: str) -> str:
    """Clean text by removing extra whitespaces and special characters."""
    if not text:
        return ""
    # Remove extra whitespaces
    text = re.sub(r'\s+', ' ', text).strip()
    return text

def slugify(text: str) -> str:
    """Convert text into a URL-friendly slug."""
    text = text.lower().strip()
    text = re.sub(r'[^\w\s-]', '', text)
    text = re.sub(r'[\s_-]+', '-', text)
    text = re.sub(r'^-+|-+$', '', text)
    return text

def format_currency(amount: float, currency: str = "$") -> str:
    """Format a number as currency."""
    return f"{currency}{amount:,.2f}"

def mask_email(email: str) -> str:
    """Mask an email address for privacy (e.g., s***y@example.com)."""
    if "@" not in email:
        return email
    user, domain = email.split("@")
    if len(user) <= 2:
        return f"{user[0]}*@{domain}"
    return f"{user[0]}{'*' * (len(user)-2)}{user[-1]}@{domain}"
