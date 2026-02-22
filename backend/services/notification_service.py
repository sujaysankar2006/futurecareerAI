"""
Notification Service - Manages user alerts and system notifications
"""

from typing import List, Dict
from datetime import datetime

class NotificationService:
    def __init__(self):
        # In-memory store: {user_email: [Notification]}
        self.notifications: Dict[str, List[Dict]] = {}
        
        # Default global notifications
        self.global_notifications = [
            {
                "id": 1,
                "type": "system",
                "message": "Welcome to Career Fit AI! Complete your profile to get started.",
                "timestamp": datetime.now().isoformat(),
                "read": False
            }
        ]

    def get_notifications(self, email: str = None) -> List[Dict]:
        """Get notifications for a user + global ones"""
        user_notifs = self.notifications.get(email, []) if email else []
        # Return combined, sorted by newest
        all_notifs = self.global_notifications + user_notifs
        return sorted(all_notifs, key=lambda x: x['timestamp'], reverse=True)

    def add_notification(self, email: str, message: str, type: str = "alert"):
        """Add a notification for a specific user"""
        if email not in self.notifications:
            self.notifications[email] = []
        
        new_notif = {
            "id": len(self.notifications[email]) + 100, # simple ID gen
            "type": type,
            "message": message,
            "timestamp": datetime.now().isoformat(),
            "read": False
        }
        self.notifications[email].append(new_notif)
        return new_notif

    def mark_read(self, email: str, notification_id: int):
        if email in self.notifications:
            for notif in self.notifications[email]:
                if notif["id"] == notification_id:
                    notif["read"] = True
                    return True
        return False

# Global Instance
notification_service = NotificationService()
