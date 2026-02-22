"""
DSA Sheet Service - Manages the structured 4-module roadmap and progress tracking.
Inspired by Striver's SDE Sheet.
"""
import uuid
from typing import List, Dict, Optional
from datetime import datetime
from schemas.dsa_schemas import DSAModule, DSATopicExpanded, ProblemEntry, Difficulty, ProblemStatus

class DSASheetService:
    def __init__(self):
        # Full Roadmap Initialization
        self.roadmap = self._initialize_roadmap()

    def _initialize_roadmap(self) -> List[DSAModule]:
        return [
            DSAModule(
                module_name="MODULE 1: BASICS",
                topics=[
                    DSATopicExpanded(
                        topic_name="Arrays",
                        problems=[
                            ProblemEntry(
                                problem_name="Largest Element in Array",
                                difficulty=Difficulty.EASY,
                                companies=["Amazon", "Google"],
                                frequency="High",
                                leetcode_link="https://leetcode.com/problems/largest-element-in-array/",
                                youtube_solution_link="https://youtu.be/37E9ckMDdTk"
                            ),
                            ProblemEntry(
                                problem_name="Second Largest Element",
                                difficulty=Difficulty.EASY,
                                companies=["Microsoft", "Samsung"],
                                frequency="High",
                                leetcode_link="https://leetcode.com/problems/second-largest-element-in-an-array/",
                            )
                        ]
                    ),
                    DSATopicExpanded(
                        topic_name="Strings",
                        problems=[
                            ProblemEntry(
                                problem_name="Reverse a String",
                                difficulty=Difficulty.EASY,
                                companies=["Adobe", "Oracle"],
                                frequency="High",
                                leetcode_link="https://leetcode.com/problems/reverse-string/",
                            )
                        ]
                    )
                ]
            ),
            DSAModule(
                module_name="MODULE 2: INTERMEDIATE PATTERNS",
                topics=[
                    DSATopicExpanded(
                        topic_name="Two Pointers",
                        problems=[
                            ProblemEntry(
                                problem_name="Two Sum II",
                                difficulty=Difficulty.MEDIUM,
                                companies=["Amazon", "Meta"],
                                frequency="High",
                                leetcode_link="https://leetcode.com/problems/two-sum-ii-input-array-is-sorted/",
                            )
                        ]
                    )
                ]
            ),
            DSAModule(
                module_name="MODULE 3: TREE & GRAPH",
                topics=[
                    DSATopicExpanded(
                        topic_name="Binary Tree",
                        problems=[
                            ProblemEntry(
                                problem_name="Level Order Traversal",
                                difficulty=Difficulty.MEDIUM,
                                companies=["Google", "Amazon"],
                                frequency="High",
                                leetcode_link="https://leetcode.com/problems/binary-tree-level-order-traversal/",
                            )
                        ]
                    )
                ]
            ),
            DSAModule(
                module_name="MODULE 4: ADVANCED",
                topics=[
                    DSATopicExpanded(
                        topic_name="Dynamic Programming",
                        problems=[
                            ProblemEntry(
                                problem_name="Climbing Stairs",
                                difficulty=Difficulty.EASY,
                                companies=["Google", "Microsoft"],
                                frequency="High",
                                leetcode_link="https://leetcode.com/problems/climbing-stairs/",
                            )
                        ]
                    )
                ]
            )
        ]

    async def get_full_roadmap(self, user_id: str) -> List[DSAModule]:
        """Fetch roadmap with merged user progress from MongoDB"""
        from db.mongo_manager import mongo_manager
        
        # 1. Fetch static roadmap (mocked for now, but can be in DB)
        modules = self.roadmap
        
        # 2. Fetch user progress
        progress_data = await mongo_manager.get_user_progress(user_id)
        progress_map = {p["problem_id"]: p for p in progress_data}
        
        # 3. Merge progress into modules
        for module in modules:
            for topic in module.topics:
                completed_count = 0
                for problem in topic.problems:
                    if problem.id in progress_map:
                        p_prog = progress_map[problem.id]
                        problem.status = ProblemStatus(p_prog["status"])
                        problem.notes = p_prog.get("notes", "")
                        problem.revision_count = p_prog.get("revision_count", 0)
                        problem.last_attempted = p_prog.get("last_attempted")
                        if problem.status == ProblemStatus.COMPLETED:
                            completed_count += 1
                
                if topic.problems:
                    topic.completion_percentage = (completed_count / len(topic.problems)) * 100
                    
        return modules

    async def update_problem_progress(self, user_id: str, problem_id: str, status: str, notes: str = "") -> Dict:
        """Update progress in MongoDB"""
        from db.mongo_manager import mongo_manager
        
        data = {
            "status": status,
            "notes": notes,
            "updated_at": datetime.utcnow()
        }
        
        # Increment revision count if it's already completed and being re-attempted
        # For simplicity, just update for now
        await mongo_manager.update_user_progress(user_id, problem_id, data)
        return {"status": "success", "message": "Progress updated"}

    async def get_user_stats(self, user_id: str) -> Dict:
        """Calculate weighted readiness score and stats from MongoDB progress"""
        from db.mongo_manager import mongo_manager
        progress = await mongo_manager.get_user_progress(user_id)
        
        completed = [p for p in progress if p.get("status") == "completed"]
        total_problems = 50 # Example baseline
        
        completion_rate = (len(completed) / total_problems) * 100 if total_problems > 0 else 0
        
        # Mocking readiness score based on completion
        readiness = 30 + (completion_rate * 0.5)
        
        return {
            "user_id": user_id,
            "overall_completion_percentage": round(completion_rate, 1),
            "streak_count": 5, # Mocked
            "readiness_score": round(readiness, 1),
            "weak_areas": ["Dynamic Programming", "Graphs"],
            "recommendations": ["Solve 3 more Greedy problems", "Try a Mock Test"]
        }

    async def get_roadmap_by_company(self, user_id: str, company: str) -> List[DSAModule]:
        """Filter roadmap problems by company tag"""
        full_roadmap = await self.get_full_roadmap(user_id)
        filtered_roadmap = []
        
        for module in full_roadmap:
            filtered_topics = []
            for topic in module.topics:
                filtered_problems = [p for p in topic.problems if company.lower() in [c.lower() for c in p.companies]]
                if filtered_problems:
                    new_topic = topic.copy()
                    new_topic.problems = filtered_problems
                    filtered_topics.append(new_topic)
            
            if filtered_topics:
                new_module = module.copy()
                new_module.topics = filtered_topics
                filtered_roadmap.append(new_module)
        
        return filtered_roadmap

# Global Instance
dsa_service = DSASheetService()
