import sqlite3
import json

conn = sqlite3.connect("backend/video_analytics.db")
conn.row_factory = sqlite3.Row
c = conn.cursor()
c.execute("SELECT id, result_json FROM video_analysis WHERE status='failed' AND result_json IS NOT NULL ORDER BY created_at DESC LIMIT 1;")
row = c.fetchone()
if row:
    data = json.loads(row['result_json'])
    print("Error:", data.get("error"))
    print("Traceback:")
    print(data.get("traceback"))
else:
    print("No recent detailed errors found.")
