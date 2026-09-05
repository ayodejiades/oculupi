import enum
import uuid
from datetime import datetime
from sqlalchemy import (
    Column,
    String,
    Float,
    Integer,
    Boolean,
    DateTime,
    Enum,
    ForeignKey,
    Text,
    JSON,
    Index,
)
from sqlalchemy.orm import relationship, declarative_base

Base = declarative_base()

class UserRole(str, enum.Enum):
    CLINICIAN = "CLINICIAN"
    PATIENT = "PATIENT"
    ADMIN = "ADMIN"

class TrajectoryStatus(str, enum.Enum):
    NORMAL = "NORMAL"
    ELEVATED = "ELEVATED"
    SEVERE = "SEVERE"
    INCONCLUSIVE = "INCONCLUSIVE"

class User(Base):
    __tablename__ = "users"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    clerk_id = Column(String, unique=True, index=True, nullable=False)
    email = Column(String, nullable=False)
    full_name = Column(String, nullable=False)
    role = Column(Enum(UserRole), default=UserRole.PATIENT, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    sessions = relationship("VomsSession", back_populates="patient", cascade="all, delete-orphan")
    reports = relationship("TrajectoryReport", back_populates="patient", cascade="all, delete-orphan")

class VomsSession(Base):
    __tablename__ = "voms_sessions"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    patient_id = Column(String, ForeignKey("users.id"), nullable=False, index=True)
    tested_at = Column(DateTime, default=datetime.utcnow)
    
    # Aggregated metrics
    total_trials = Column(Integer, nullable=False)
    valid_trials = Column(Integer, default=0, nullable=False)
    invalid_trials = Column(Integer, default=0, nullable=False)
    avg_latency_ms = Column(Float, nullable=False)
    min_latency_ms = Column(Float, nullable=False)
    max_latency_ms = Column(Float, nullable=False)
    accuracy_pct = Column(Float, nullable=False)
    
    # Raw trial list (Strictly numerical eye-tracking data, 0 image bytes)
    raw_metrics = Column(JSON, nullable=False)
    symptom_scores = Column(JSON, nullable=True)

    # Relationships
    patient = relationship("User", back_populates="sessions")
    report = relationship("TrajectoryReport", back_populates="session", uselist=False, cascade="all, delete-orphan")

class TrajectoryReport(Base):
    __tablename__ = "trajectory_reports"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    session_id = Column(String, ForeignKey("voms_sessions.id"), unique=True, nullable=False)
    patient_id = Column(String, ForeignKey("users.id"), nullable=False, index=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    # Multi-Agent Synthesized Clinical Data
    pii_audit_passed = Column(Boolean, default=True)
    overall_status = Column(Enum(TrajectoryStatus), default=TrajectoryStatus.NORMAL, nullable=False)
    vestibular_score = Column(Float, nullable=False)  # 0-100 index
    cognitive_score = Column(Float, nullable=False)   # 0-100 index
    saccadic_delay_ms = Column(Float, nullable=False)
    baseline_delta_pct = Column(Float, default=0.0)    # % change vs baseline
    
    clinical_summary = Column(Text, nullable=False)
    recommendations = Column(JSON, default=list)
    integrity_hash = Column(String, nullable=True)
    agent_outputs_raw = Column(JSON, default=dict)

    # Relationships
    session = relationship("VomsSession", back_populates="report")
    patient = relationship("User", back_populates="reports")

class JobStatus(str, enum.Enum):
    PENDING = "PENDING"
    PROCESSING = "PROCESSING"
    COMPLETE = "COMPLETE"
    FAILED = "FAILED"

class VomsJob(Base):
    __tablename__ = "voms_jobs"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    session_id = Column(String, ForeignKey("voms_sessions.id"), unique=True, nullable=False, index=True)
    patient_id = Column(String, ForeignKey("users.id"), nullable=False, index=True)
    status = Column(Enum(JobStatus), default=JobStatus.PENDING, nullable=False, index=True)
    attempts = Column(Integer, default=0, nullable=False)
    last_error = Column(Text, nullable=True)
    payload = Column(JSON, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    __table_args__ = (
        Index("ix_voms_jobs_status_created", "status", "created_at"),
    )
