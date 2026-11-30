"""EMI & Interest Alarm CRUD and mark-paid REST API routes."""

from __future__ import annotations

from flask import Blueprint, jsonify, request

from extensions import db
from models import EmiAlarm, UserProfile
from utils.date_helpers import compute_alarm_schedule

alarms_bp = Blueprint("alarms", __name__, url_prefix="/api/alarms")


def _parse_alarm_payload(data: dict) -> tuple[dict | None, str | None]:
    """Validate and normalize incoming EMI alarm JSON payload."""
    if not isinstance(data, dict):
        return None, "Invalid JSON payload."

    title = str(data.get("title", "")).strip()
    lender_name = str(data.get("lender_name", "")).strip()
    if not title:
        return None, "Alarm title is required."
    if not lender_name:
        lender_name = "Personal / Bank"

    try:
        emi_amount = float(data.get("emi_amount", 0))
        due_day = int(data.get("due_day", 1))
        remaining_tenure_months = int(data.get("remaining_tenure_months", 12))
        advance_alert_days = int(data.get("advance_alert_days", 4))
    except (TypeError, ValueError):
        return None, "Amount, due day, tenure, and alert window must be valid numbers."

    if emi_amount <= 0:
        return None, "EMI amount must be greater than zero."
    if not (1 <= due_day <= 31):
        return None, "Monthly due day must be between 1 and 31."
    if remaining_tenure_months < 1:
        return None, "Remaining tenure must be at least 1 month."
    if not (1 <= advance_alert_days <= 7):
        return None, "Advance alert window must be between 1 and 7 days."

    return {
        "title": title[:120],
        "lender_name": lender_name[:120],
        "emi_amount": emi_amount,
        "due_day": due_day,
        "remaining_tenure_months": remaining_tenure_months,
        "advance_alert_days": advance_alert_days,
    }, None


@alarms_bp.get("")
def list_alarms():
    """Return all EMI alarms sorted by urgency (upcoming unpaid first)."""
    alarms = EmiAlarm.query.all()
    serialized = [alarm.to_dict() for alarm in alarms]
    serialized.sort(key=lambda item: (item["is_paid_current_cycle"], item["days_until_due"]))
    due_soon_count = sum(1 for item in serialized if item["is_due_soon"])
    return jsonify({"alarms": serialized, "due_soon_count": due_soon_count})


@alarms_bp.post("")
def create_alarm():
    """Create a new EMI or credit statement alarm."""
    parsed, error = _parse_alarm_payload(request.get_json(silent=True) or {})
    if error:
        return jsonify({"error": error}), 400

    user = UserProfile.query.first()
    alarm = EmiAlarm(user_id=user.id if user else 1, **parsed)
    db.session.add(alarm)
    db.session.commit()
    return jsonify({"alarm": alarm.to_dict()}), 201


@alarms_bp.put("/<int:alarm_id>")
def update_alarm(alarm_id: int):
    """Update an existing EMI alarm."""
    alarm = db.session.get(EmiAlarm, alarm_id)
    if not alarm:
        return jsonify({"error": "EMI alarm not found."}), 404

    parsed, error = _parse_alarm_payload(request.get_json(silent=True) or {})
    if error:
        return jsonify({"error": error}), 400

    for key, value in parsed.items():
        setattr(alarm, key, value)

    db.session.commit()
    return jsonify({"alarm": alarm.to_dict()})


@alarms_bp.patch("/<int:alarm_id>/toggle-paid")
def toggle_alarm_paid(alarm_id: int):
    """Toggle paid status for the alarm's current active billing cycle."""
    alarm = db.session.get(EmiAlarm, alarm_id)
    if not alarm:
        return jsonify({"error": "EMI alarm not found."}), 404

    # Compute the base active cycle without paid shift to inspect current period key
    base_schedule = compute_alarm_schedule(
        due_day=alarm.due_day,
        advance_alert_days=alarm.advance_alert_days,
        last_paid_period=None,
    )
    current_period = base_schedule["active_period"]

    if alarm.last_paid_period == current_period:
        alarm.last_paid_period = None
    else:
        alarm.last_paid_period = current_period

    db.session.commit()
    return jsonify({"alarm": alarm.to_dict()})


@alarms_bp.delete("/<int:alarm_id>")
def delete_alarm(alarm_id: int):
    """Delete an EMI alarm."""
    alarm = db.session.get(EmiAlarm, alarm_id)
    if not alarm:
        return jsonify({"error": "EMI alarm not found."}), 404

    db.session.delete(alarm)
    db.session.commit()
    return jsonify({"deleted_id": alarm_id})
