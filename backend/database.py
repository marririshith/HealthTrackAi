import os
from contextlib import contextmanager, closing
from pathlib import Path

import pyodbc


DEFAULT_CONNECTION = (
    r"DRIVER={ODBC Driver 18 for SQL Server};SERVER=localhost\SQLEXPRESS;"
    "DATABASE=healthcare;Trusted_Connection=yes;Encrypt=yes;TrustServerCertificate=yes"
)


@contextmanager
def database():
    settings = os.environ.get("HEALTHTRACK_ODBC", DEFAULT_CONNECTION)
    with closing(pyodbc.connect(settings, timeout=5)) as connection:
        with connection:
            yield connection.cursor()


if __name__ == "__main__":
    with database() as cursor:
        cursor.execute(Path(__file__).with_name("schema.sql").read_text(encoding="utf8"))
    print("HealthTrack authentication tables ready.")
