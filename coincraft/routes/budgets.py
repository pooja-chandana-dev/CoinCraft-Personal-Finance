"""Budget plan CRUD REST API routes."""

from __future__ import annotations

from flask import Blueprint, jsonify, request

from extensions import db
from models import BudgetPlan, UserProfile

budgets_bp = Blueprint("budgets", __name__, url_prefix="/api/budgets")


def _parse_budget_payload(data: dict) -> tuple[dict | None, str | None]:
    """Validate and normalize incoming budget JSON payload."""
    if not isinstance(data, dict):
        return None, "Invalid JSON payload."

    plan_name = str(data.get("plan_name", "")).strip()
    if not plan_name:
        return None, "Plan name is required."

    try:
        monthly_income = float(data.get("monthly_income", 0))
        needs_amount = float(data.get("needs_amount", 0))
        wants_amount = float(data.get("wants_amount", 0))
        savings_amount = float(data.get("savings_amount", 0))
        target_needs_pct = float(data.get("target_needs_pct", 50.0))
        target_wants_pct = float(data.get("target_wants_pct", 30.0))
        target_savings_pct = float(data.get("target_savings_pct", 20.0))
    except (TypeError, ValueError):
        return None, "Budget numeric fields must be valid numbers."

    if monthly_income <= 0:
        return None, "Monthly income must be greater than zero."
    if min(needs_amount, wants_amount, savings_amount) < 0:
        return None, "Allocation amounts cannot be negative."

    mode = str(data.get("mode", "50-30-20")).strip()
    if mode not in {"50-30-20", "custom"}:
        mode = "50-30-20"

    if mode == "50-30-20":
        target_needs_pct, target_wants_pct, target_savings_pct = 50.0, 30.0, 20.0

    return {
        "plan_name": plan_name[:100],
        "monthly_income": monthly_income,
        "needs_amount": needs_amount,
        "wants_amount": wants_amount,
        "savings_amount": savings_amount,
        "mode": mode,
        "target_needs_pct": target_needs_pct,
        "target_wants_pct": target_wants_pct,
        "target_savings_pct": target_savings_pct,
    }, None


@budgets_bp.get("")
def list_budgets():
    """Return all saved budget plans ordered by most recently updated."""
    plans = BudgetPlan.query.order_by(BudgetPlan.updated_at.desc(), BudgetPlan.id.desc()).all()
    return jsonify({"budgets": [p.to_dict() for p in plans]})


@budgets_bp.post("")
def create_budget():
    """Create a new saved monthly budget plan."""
    parsed, error = _parse_budget_payload(request.get_json(silent=True) or {})
    if error:
        return jsonify({"error": error}), 400

    user = UserProfile.query.first()
    plan = BudgetPlan(user_id=user.id if user else 1, **parsed)
    db.session.add(plan)
    db.session.commit()
    return jsonify({"budget": plan.to_dict()}), 201


@budgets_bp.put("/<int:budget_id>")
def update_budget(budget_id: int):
    """Update an existing budget plan."""
    plan = db.session.get(BudgetPlan, budget_id)
    if not plan:
        return jsonify({"error": "Budget plan not found."}), 404

    parsed, error = _parse_budget_payload(request.get_json(silent=True) or {})
    if error:
        return jsonify({"error": error}), 400

    for key, value in parsed.items():
        setattr(plan, key, value)

    db.session.commit()
    return jsonify({"budget": plan.to_dict()})


@budgets_bp.delete("/<int:budget_id>")
def delete_budget(budget_id: int):
    """Delete a saved budget plan."""
    plan = db.session.get(BudgetPlan, budget_id)
    if not plan:
        return jsonify({"error": "Budget plan not found."}), 404

    db.session.delete(plan)
    db.session.commit()
    return jsonify({"deleted_id": budget_id})
