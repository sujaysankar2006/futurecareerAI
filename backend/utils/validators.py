import re
from typing import Tuple

def validate_email(email: str) -> bool:
    """Check if an email is valid."""
    pattern = r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$'
    return bool(re.match(pattern, email))

def validate_password_strength(password: str) -> Tuple[bool, str]:
    """
    Check if a password is strong enough.
    Returns (True, "Success") or (False, Error message).
    """
    if len(password) < 8:
        return False, "Password must be at least 8 characters long"
    if not any(char.isdigit() for char in password):
        return False, "Password must contain at least one digit"
    if not any(char.isupper() for char in password):
        return False, "Password must contain at least one uppercase letter"
    if not any(char.islower() for char in password):
        return False, "Password must contain at least one lowercase letter"
    if not any(char in "!@#$%^&*()-_+=[]{}|;:,.<>?/" for char in password):
        return False, "Password must contain at least one special character"
    
    return True, "Strong password"

def is_phone_number(phone: str) -> bool:
    """Basic phone number validation."""
    # This is a simple regex for international or local formats
    pattern = r'^\+?[1-9]\d{1,14}$'
    return bool(re.match(pattern, phone))
