"""Flask blueprint registration for CoinCraft."""

from routes.alarms import alarms_bp
from routes.budgets import budgets_bp
from routes.pages import pages_bp
from routes.quotes import quotes_bp


def register_blueprints(app) -> None:
    """Attach all page and API blueprints to the Flask app."""
    app.register_blueprint(pages_bp)
    app.register_blueprint(quotes_bp)
    app.register_blueprint(budgets_bp)
    app.register_blueprint(alarms_bp)
