"""
MongoDB Manager - Handles connection and common queries for the DSA Sheet.
"""
from motor.motor_asyncio import AsyncIOMotorClient
import os
from typing import Optional, List, Dict
from datetime import datetime

class MongoDBManager:
    def __init__(self):
        self.client: Optional[AsyncIOMotorClient] = None
        self.db = None
        # In a real app, these would come from env vars
        self.uri = os.getenv("MONGODB_URI", "mongodb://localhost:27017")
        self.db_name = "careerfit_ai"

    async def connect(self):
        try:
            self.client = AsyncIOMotorClient(self.uri)
            self.db = self.client[self.db_name]
            print("Connected to MongoDB successfully")
        except Exception as e:
            print(f"Failed to connect to MongoDB: {e}")

    async def disconnect(self):
        if self.client:
            self.client.close()

    async def update_user_progress(self, user_id: str, problem_id: str, data: Dict):
        """Update problem status, notes, and revision data"""
        await self.db.user_progress.update_one(
            {"user_id": user_id, "problem_id": problem_id},
            {"$set": {**data, "last_attempted": datetime.utcnow()}},
            upsert=True
        )

    async def get_user_progress(self, user_id: str) -> List[Dict]:
        """Fetch all progress for a user"""
        cursor = self.db.user_progress.find({"user_id": user_id})
        return await cursor.to_list(length=1000)

    async def get_roadmap_data(self) -> List[Dict]:
        """Fetch the full roadmap definition"""
        cursor = self.db.dsa_roadmap.find({})
        return await cursor.to_list(length=100)

# Global Instance
mongo_manager = MongoDBManager()
