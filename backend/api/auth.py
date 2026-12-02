from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm, OAuth2PasswordBearer
from datetime import timedelta
from services.auth_service import auth_service
from models import UserRegister, Token
from jose import JWTError, jwt
from starlette.responses import RedirectResponse
from fastapi import Request
from google_auth_oauthlib.flow import Flow
from google.oauth2 import id_token
from google.auth.transport import requests
from pydantic import BaseModel
import os
import json
from urllib.parse import urlencode

router = APIRouter(prefix="/auth", tags=["auth"])
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/auth/login")

async def get_current_user(token: str = Depends(oauth2_scheme)):
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = jwt.decode(token, auth_service.SECRET_KEY, algorithms=[auth_service.ALGORITHM])
        email: str = payload.get("sub")
        if email is None:
            raise credentials_exception
    except JWTError:
        raise credentials_exception
    
    return {"email": email}

@router.post("/register", response_model=Token)
async def register(user_data: UserRegister):
    result = auth_service.create_user(user_data.dict())
    if not result["success"]:
        raise HTTPException(status_code=400, detail=result["error"])
    
    access_token_expires = timedelta(minutes=auth_service.ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = auth_service.create_access_token(
        data={"sub": user_data.email}, expires_delta=access_token_expires
    )
    return {"access_token": access_token, "token_type": "bearer", "full_name": user_data.full_name, "email": user_data.email}

@router.post("/login", response_model=Token)
async def login(form_data: OAuth2PasswordRequestForm = Depends()):
    user = auth_service.authenticate_user(form_data.username, form_data.password)
    if not user:
        raise HTTPException(
            status_code=401,
            detail="Incorrect username or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    access_token_expires = timedelta(minutes=auth_service.ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = auth_service.create_access_token(
        data={"sub": user["email"]}, expires_delta=access_token_expires
    )
    return {"access_token": access_token, "token_type": "bearer", "full_name": user.get("full_name"), "email": user.get("email")}

class GoogleToken(BaseModel):
    token: str

@router.post("/google", response_model=Token)
async def google_login(token_data: GoogleToken):
    try:
        # Verify the Google token
        idinfo = id_token.verify_oauth2_token(token_data.token, requests.Request())

        # Get user info from the token
        email = idinfo['email']
        name = idinfo.get('name', '')
        
        # Create or retrieve user (handled by auth_service)
        user = auth_service.create_google_user(email, name)
        
        # Create access token
        access_token_expires = timedelta(minutes=auth_service.ACCESS_TOKEN_EXPIRE_MINUTES)
        access_token = auth_service.create_access_token(
            data={"sub": user["email"]}, expires_delta=access_token_expires
        )
        return {"access_token": access_token, "token_type": "bearer", "full_name": user.get("full_name"), "email": user.get("email")}
        
    except ValueError as e:
        # Invalid token
        raise HTTPException(status_code=401, detail=f"Invalid Google token: {str(e)}")
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/google/callback")
async def google_auth_callback(request: Request):
    try:
        # Get the authorization code from the request
        code = request.query_params.get('code')
        if not code:
            raise HTTPException(status_code=400, detail="Authorization code not found")

        # Create the flow using the client secrets
        # Note: In a real app, use environment variables or a secure vault
        client_config = {
            "web": {
                "client_id": "",
                "client_secret": " ",
                "auth_uri": " ",
                "token_uri": " ",
                "auth_provider_x509_cert_url": " ",
                "redirect_uris": ["" ]
            }
        }
        
        flow = Flow.from_client_config(
            client_config,
            scopes=['openid', 'https://www.googleapis.com/auth/userinfo.email', 'https://www.googleapis.com/auth/userinfo.profile'],
            redirect_uri=str(request.url_for("google_auth_callback"))
        )

        # Exchange the authorization code for a token
        flow.fetch_token(code=code)
        credentials = flow.credentials
        
        # Verify the ID token
        id_info = id_token.verify_oauth2_token(
            credentials.id_token,
            requests.Request(),
            client_config["web"]["client_id"]
        )

        email = id_info['email']
        name = id_info.get('name', '')

        # Create or retrieve user
        user = auth_service.create_google_user(email, name)

        # Create access token
        access_token_expires = timedelta(minutes=auth_service.ACCESS_TOKEN_EXPIRE_MINUTES)
        access_token = auth_service.create_access_token(
            data={"sub": user["email"]}, expires_delta=access_token_expires
        )

        # Redirect to frontend with token and name
        driver_url = "/index.html?" + urlencode({
            "token": access_token,
            "name": user.get("full_name", "User"),
            "email": user.get("email", ""),
        })
        return RedirectResponse(url=driver_url)

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
