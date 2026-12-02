"""Validate generated analysis before it reaches the resume results UI."""

from pydantic import BaseModel, Field


class SkillsMatch(BaseModel):
    score: float = Field(default=0, ge=0, le=100)
    matched: list[str] = Field(default_factory=list)
    missing: list[str] = Field(default_factory=list)
    partial: list[str] = Field(default_factory=list)


class SoftSkills(BaseModel):
    present: list[str] = Field(default_factory=list)
    missing: list[str] = Field(default_factory=list)


class ExperienceAlignment(BaseModel):
    analysis: str = ""
    gaps: list[str] = Field(default_factory=list)
    recommendations: list[str] = Field(default_factory=list)


class MissingKeywords(BaseModel):
    skills: list[str] = Field(default_factory=list)
    tools: list[str] = Field(default_factory=list)
    responsibilities: list[str] = Field(default_factory=list)


class RewriteSuggestions(BaseModel):
    summary: str = ""
    bullet_points: list[str] = Field(default_factory=list)


class ResumeAnalysis(BaseModel):
    ats_score: float = Field(ge=0, le=100)
    skills_match: SkillsMatch
    soft_skills: SoftSkills = Field(default_factory=SoftSkills)
    experience_alignment: ExperienceAlignment = Field(default_factory=ExperienceAlignment)
    missing_keywords: MissingKeywords = Field(default_factory=MissingKeywords)
    recommendations: list[str]
    rewrite_suggestions: RewriteSuggestions = Field(default_factory=RewriteSuggestions)
    final_verdict: str = ""
    assessment: str = ""
    roadmap: dict = Field(default_factory=dict)
