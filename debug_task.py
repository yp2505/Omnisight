import os
from sqlalchemy import select
from backend.database import SessionLocal
from backend.models import VideoAnalysis
from backend.tasks import process_video_task
import traceback

db = SessionLocal()
latest = db.execute(select(VideoAnalysis).order_by(VideoAnalysis.created_at.desc())).scalars().first()
if not latest:
    print("No videos found")
else:
    print(f"Testing video: {latest.file_path}")
    print(f"Current status: {latest.status}")
    try:
        process_video_task(str(latest.id), latest.file_path)
        print("Success")
    except Exception as e:
        print("Failed!")
        traceback.print_exc()

