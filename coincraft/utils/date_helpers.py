"""Date and billing-cycle calculation helpers for EMI & interest alarms."""

from __future__ import annotations

import calendar
from datetime import date


def clamp_due_date(year: int, month: int, due_day: int) -> date:
    """Return a valid date in (year, month) clamping due_day to the month's length."""
    days_in_month = calendar.monthrange(year, month)[1]
    return date(year, month, max(1, min(due_day, days_in_month)))


def add_months(year: int, month: int, delta: int) -> tuple[int, int]:
    """Shift (year, month) forward or backward by delta months."""
    zero_based = (year * 12 + (month - 1)) + delta
    new_year, new_month_zero = divmod(zero_based, 12)
    return new_year, new_month_zero + 1


def compute_alarm_schedule(
    due_day: int,
    advance_alert_days: int,
    last_paid_period: str | None,
    reference_date: date | None = None,
) -> dict:
    """Compute active cycle, next due date, days remaining, and alert flags.

    When today is past this month's due day, the active cycle advances to next month.
    If the active cycle has already been marked paid (last_paid_period matches YYYY-MM),
    the next unpaid due date shifts forward one month so alert banners clear immediately.
    """
    today = reference_date or date.today()
    this_month_due = clamp_due_date(today.year, today.month, due_day)

    if today <= this_month_due:
        active_due = this_month_due
    else:
        next_y, next_m = add_months(today.year, today.month, 1)
        active_due = clamp_due_date(next_y, next_m, due_day)

    active_period = f"{active_due.year:04d}-{active_due.month:02d}"
    is_paid_current_cycle = last_paid_period == active_period

    if is_paid_current_cycle:
        after_y, after_m = add_months(active_due.year, active_due.month, 1)
        next_due = clamp_due_date(after_y, after_m, due_day)
    else:
        next_due = active_due

    days_until_due = (next_due - today).days
    is_due_today = (not is_paid_current_cycle) and (days_until_due == 0)
    is_due_soon = (not is_paid_current_cycle) and (0 <= days_until_due <= advance_alert_days)

    return {
        "active_period": active_period,
        "next_due_date": next_due.isoformat(),
        "days_until_due": days_until_due,
        "is_paid_current_cycle": is_paid_current_cycle,
        "is_due_today": is_due_today,
        "is_due_soon": is_due_soon,
    }
