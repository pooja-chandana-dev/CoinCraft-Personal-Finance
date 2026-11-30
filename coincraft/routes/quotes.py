"""Quotes REST API routes."""

import random

from flask import Blueprint, jsonify, request

from models import Quote

quotes_bp = Blueprint("quotes", __name__, url_prefix="/api/quotes")


@quotes_bp.get("")
def list_quotes():
    """Return all curated bilingual money-saving quotes."""
    quotes = Quote.query.order_by(Quote.id.asc()).all()
    return jsonify({"quotes": [q.to_dict() for q in quotes]})


@quotes_bp.get("/random")
def random_quote():
    """Return a single random quote, optionally excluding current quote ID."""
    exclude_id = request.args.get("exclude_id", type=int)
    query = Quote.query
    if exclude_id is not None:
        filtered = query.filter(Quote.id != exclude_id).all()
        pool = filtered if filtered else query.all()
    else:
        pool = query.all()

    if not pool:
        return jsonify({"error": "No quotes available"}), 404

    chosen = random.choice(pool)
    return jsonify({"quote": chosen.to_dict()})
