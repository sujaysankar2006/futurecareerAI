"""
Authentication Service - Handles User Login, Signup, and Token Management
"""

from jose import JWTError, jwt
from passlib.context import CryptContext
from datetime import datetime, timedelta
from typing import Optional, Dict

class AuthService:
    def __init__(self):
        # Configuration
        self.SECRET_KEY = "your_super_secret_key_change_this_production"
        self.ALGORITHM = "HS256"
        self.ACCESS_TOKEN_EXPIRE_MINUTES = 30
        
        # Password Hashing
        self.pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
        
        # Mock Database (In-memory for demo)
        self.users_db: Dict[str, Dict] = {}

    def verify_password(self, plain_password, hashed_password):
        return self.pwd_context.verify(plain_password, hashed_password)

    def get_password_hash(self, password):
        return self.pwd_context.hash(password)

    def create_user(self, user_data: Dict) -> Dict:
        """Register a new user"""
        email = user_data.get("email")
        if email in self.users_db:
            return {"success": False, "error": "User already exists"}
        
        hashed_password = self.get_password_hash(user_data.get("password"))
        user_entry = {
            "email": email,
            "full_name": user_data.get("full_name"),
            "hashed_password": hashed_password,
            "role": "user"
        }
        self.users_db[email] = user_entry
        return {"success": True, "message": "User registered successfully"}

    def authenticate_user(self, email, password):
        """Authenticate user and return user object if valid"""
        user = self.users_db.get(email)
        if not user:
            return False
        if not self.verify_password(password, user["hashed_password"]):
            return False
        return user

    def create_access_token(self, data: dict, expires_delta: Optional[timedelta] = None):
        """Generate JWT Access Token"""
        to_encode = data.copy()
        if expires_delta:
            expire = datetime.utcnow() + expires_delta
        else:
            expire = datetime.utcnow() + timedelta(minutes=15)
        to_encode.update({"exp": expire})
        encoded_jwt = jwt.encode(to_encode, self.SECRET_KEY, algorithm=self.ALGORITHM)
        return encoded_jwt

    def create_google_user(self, email: str, name: str) -> Dict:
        """Create or retrieve a user from Google OAuth"""
        if email in self.users_db:
            return self.users_db[email]
        
        user_entry = {
            "email": email,
            "full_name": name,
            "hashed_password": None,  # No password for OAuth users
            "role": "user"
        }
        self.users_db[email] = user_entry
        return user_entry

# Global Instance
auth_service = AuthService()
