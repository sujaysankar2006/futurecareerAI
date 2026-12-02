"""Models for the DSA roadmap and per-problem progress."""

from datetime import datetime
from enum import Enum
from typing import List, Optional
from uuid import NAMESPACE_URL, uuid5

from pydantic import BaseModel, Field, model_validator


class Difficulty(str, Enum):
    EASY = "easy"
    MEDIUM = "medium"
    HARD = "hard"


class ProblemStatus(str, Enum):
    NOT_STARTED = "not_started"
    IN_PROGRESS = "in_progress"
    COMPLETED = "completed"


class ProblemEntry(BaseModel):
    problem_name: str
    difficulty: Difficulty
    id: str = ""
    companies: List[str] = Field(default_factory=list)
    frequency: Optional[str] = None
    leetcode_link: Optional[str] = None
    youtube_solution_link: Optional[str] = None
    status: ProblemStatus = ProblemStatus.NOT_STARTED
    notes: str = ""
    revision_count: int = Field(default=0, ge=0)
    last_attempted: Optional[datetime] = None

    @model_validator(mode="after")
    def set_problem_id(self) -> "ProblemEntry":
        # Progress is stored by string ID in MongoDB, so IDs must survive restarts.
        # An explicit ID can preserve progress if a problem's name or link changes.
        if not self.id:
            identity = self.leetcode_link or self.problem_name.strip().casefold()
            self.id = str(uuid5(NAMESPACE_URL, f"careerfit:dsa:{identity}"))
        return self


class DSATopicExpanded(BaseModel):
    topic_name: str
    problems: List[ProblemEntry] = Field(default_factory=list)
    completion_percentage: float = Field(default=0.0, ge=0, le=100)


class DSAModule(BaseModel):
    module_name: str
    topics: List[DSATopicExpanded] = Field(default_factory=list)
