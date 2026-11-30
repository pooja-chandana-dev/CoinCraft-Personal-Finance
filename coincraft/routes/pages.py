"""Page rendering and health check routes."""

from flask import Blueprint, jsonify, render_template

pages_bp = Blueprint("pages", __name__)


@pages_bp.get("/")
def index():
    """Render the main CoinCraft single-page dashboard."""
    return render_template("index.html")


@pages_bp.get("/api/health")
def health():
    """Return service health status."""
    return jsonify({"status": "ok", "service": "coincraft"})
