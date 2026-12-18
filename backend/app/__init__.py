"""AEGIX backend package initialization."""

import os

# Ensures SQLAlchemy runs cleanly in restricted environments (e.g., Windows WDAC)
# without requiring compiled Cython extensions.
os.environ.setdefault("DISABLE_SQLALCHEMY_CEXT", "1")
