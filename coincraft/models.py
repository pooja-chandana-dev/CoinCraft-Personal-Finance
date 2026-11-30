"""SQLAlchemy database models for CoinCraft."""

from __future__ import annotations

from datetime import datetime, timezone

from extensions import db
from utils.date_helpers import compute_alarm_schedule


def utc_now() -> datetime:
    """Return timezone-aware UTC timestamp."""
    return datetime.now(timezone.utc)


class UserProfile(db.Model):
    """User profile storing default language preference and owning budgets/alarms."""

    __tablename__ = "user_profiles"

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(80), nullable=False, default="CoinCraft User")
    preferred_language = db.Column(db.String(5), nullable=False, default="en")
    created_at = db.Column(db.DateTime(timezone=True), nullable=False, default=utc_now)

    budgets = db.relationship(
        "BudgetPlan", back_populates="user", cascade="all, delete-orphan"
    )
    alarms = db.relationship(
        "EmiAlarm", back_populates="user", cascade="all, delete-orphan"
    )

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "name": self.name,
            "preferred_language": self.preferred_language,
        }


class Quote(db.Model):
    """Bilingual bank of practical money-saving and financial discipline quotes."""

    __tablename__ = "quotes"

    id = db.Column(db.Integer, primary_key=True)
    text_en = db.Column(db.Text, nullable=False)
    text_hi = db.Column(db.Text, nullable=False)
    author_en = db.Column(db.String(120), nullable=False)
    author_hi = db.Column(db.String(120), nullable=False)
    category = db.Column(db.String(40), nullable=False, default="saving")

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "text_en": self.text_en,
            "text_hi": self.text_hi,
            "author_en": self.author_en,
            "author_hi": self.author_hi,
            "category": self.category,
        }


class BudgetPlan(db.Model):
    """Saved monthly smart budget allocation in INR."""

    __tablename__ = "budget_plans"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(
        db.Integer, db.ForeignKey("user_profiles.id"), nullable=False, default=1
    )
    plan_name = db.Column(db.String(100), nullable=False)
    monthly_income = db.Column(db.Float, nullable=False)
    needs_amount = db.Column(db.Float, nullable=False)
    wants_amount = db.Column(db.Float, nullable=False)
    savings_amount = db.Column(db.Float, nullable=False)
    mode = db.Column(db.String(20), nullable=False, default="50-30-20")
    target_needs_pct = db.Column(db.Float, nullable=False, default=50.0)
    target_wants_pct = db.Column(db.Float, nullable=False, default=30.0)
    target_savings_pct = db.Column(db.Float, nullable=False, default=20.0)
    updated_at = db.Column(
        db.DateTime(timezone=True), nullable=False, default=utc_now, onupdate=utc_now
    )

    user = db.relationship("UserProfile", back_populates="budgets")

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "user_id": self.user_id,
            "plan_name": self.plan_name,
            "monthly_income": round(self.monthly_income, 2),
            "needs_amount": round(self.needs_amount, 2),
            "wants_amount": round(self.wants_amount, 2),
            "savings_amount": round(self.savings_amount, 2),
            "mode": self.mode,
            "target_needs_pct": round(self.target_needs_pct, 1),
            "target_wants_pct": round(self.target_wants_pct, 1),
            "target_savings_pct": round(self.target_savings_pct, 1),
            "updated_at": self.updated_at.isoformat() if self.updated_at else None,
        }


class EmiAlarm(db.Model):
    """Recurring monthly EMI or credit statement alarm with advance reminder window."""

    __tablename__ = "emi_alarms"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(
        db.Integer, db.ForeignKey("user_profiles.id"), nullable=False, default=1
    )
    title = db.Column(db.String(120), nullable=False)
    lender_name = db.Column(db.String(120), nullable=False)
    emi_amount = db.Column(db.Float, nullable=False)
    due_day = db.Column(db.Integer, nullable=False)
    remaining_tenure_months = db.Column(db.Integer, nullable=False, default=12)
    advance_alert_days = db.Column(db.Integer, nullable=False, default=4)
    last_paid_period = db.Column(db.String(7), nullable=True)
    created_at = db.Column(db.DateTime(timezone=True), nullable=False, default=utc_now)

    user = db.relationship("UserProfile", back_populates="alarms")

    def to_dict(self) -> dict:
        schedule = compute_alarm_schedule(
            due_day=self.due_day,
            advance_alert_days=self.advance_alert_days,
            last_paid_period=self.last_paid_period,
        )
        effective_months = (
            max(0, self.remaining_tenure_months - 1)
            if schedule["is_paid_current_cycle"]
            else self.remaining_tenure_months
        )
        return {
            "id": self.id,
            "user_id": self.user_id,
            "title": self.title,
            "lender_name": self.lender_name,
            "emi_amount": round(self.emi_amount, 2),
            "due_day": self.due_day,
            "remaining_tenure_months": self.remaining_tenure_months,
            "effective_remaining_months": effective_months,
            "total_remaining_commitment": round(self.emi_amount * effective_months, 2),
            "advance_alert_days": self.advance_alert_days,
            "last_paid_period": self.last_paid_period,
            **schedule,
        }
