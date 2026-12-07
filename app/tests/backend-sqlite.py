"""D1-shaped test bridge backed by real, transactional SQLite, not SQL mocks."""
import json
import sqlite3
import sys

connection = sqlite3.connect(":memory:", isolation_level=None)
connection.row_factory = sqlite3.Row
connection.execute("PRAGMA foreign_keys = ON")
for path in sys.argv[1:]:
    with open(path, encoding="utf-8") as migration:
        connection.executescript(migration.read())


def execute(statement):
    before = connection.total_changes
    cursor = connection.execute(statement["sql"], statement.get("bindings", []))
    rows = [dict(row) for row in cursor.fetchall()] if cursor.description else []
    return {"success": True, "results": rows, "meta": {"changes": connection.total_changes - before}}


for line in sys.stdin:
    command = json.loads(line)
    try:
        if command["kind"] == "batch":
            connection.execute("BEGIN IMMEDIATE")
            try:
                result = [execute(statement) for statement in command["statements"]]
                connection.execute("COMMIT")
            except Exception:
                connection.execute("ROLLBACK")
                raise
        else:
            result = execute(command)
        response = {"id": command["id"], "result": result}
    except Exception as error:
        response = {"id": command["id"], "error": str(error)}
    print(json.dumps(response), flush=True)
