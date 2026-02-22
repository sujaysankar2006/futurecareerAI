from fastapi import APIRouter, Depends
from services.notification_service import notification_service
from models import NotificationPreferences
from api.auth import get_current_user

from services.job_service import job_service

router = APIRouter(prefix="/notifications", tags=["notifications"])

@router.get("")
async def get_notifications(user: dict = Depends(get_current_user)):
    """Get all notifications for logged-in user"""
    data = notification_service.get_notifications(user["email"])
    return {"success": True, "count": len(data), "data": data}

@router.post("/subscribe")
async def subscribe_notifications(prefs: NotificationPreferences, user: dict = Depends(get_current_user)):
    """Subscribe user to specific alerts"""
    notification_service.add_notification(
        user["email"], 
        f"You subscribed to alerts for: {', '.join(prefs.roles)}",
        "success"
    )
    return {"success": True, "message": "Preferences updated successfully"}

@router.get("/alerts")
async def get_alerts_public(user_roles: str = "all"):
    """Public alerts endpoint featuring daily fresh jobs"""
    # Fetch today's fresh jobs to include in alerts
    fresh_jobs = await job_service.fetch_jobs_daily()
    
    # Convert some jobs into notification format
    job_alerts = []
    for job in fresh_jobs[:5]:
        job_alerts.append({
            "id": job["id"],
            "type": "new",
            "message": f"New {job['title']} role at {job['company']}",
            "location": job["location"]["city"],
            "salary": job["salary"],
            "apply_link": job["apply_link"],
            "timestamp": job["posted_date"]
        })

    all_alerts = job_alerts + notification_service.global_notifications
    return {
        "success": True, 
        "count": len(all_alerts), 
        "data": all_alerts
    }
