"""CoinCraft Flask application entrypoint."""

from __future__ import annotations

import os

from flask import Flask

from config import Config, INSTANCE_DIR
from extensions import db
from routes import register_blueprints
from seed import seed_database


def create_app(test_config: dict | None = None) -> Flask:
    """Create and configure the CoinCraft Flask application."""
    os.makedirs(INSTANCE_DIR, exist_ok=True)

    app = Flask(__name__)
    app.config.from_object(Config)
    if test_config:
        app.config.update(test_config)

    db.init_app(app)
    register_blueprints(app)

    with app.app_context():
        db.create_all()
        seed_database()

    return app


app = create_app()

if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5050, debug=False)
