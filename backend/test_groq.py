import os
import sys

from dotenv import load_dotenv
load_dotenv(".env")

from tasks import process_video_task
from database import SessionLocal
from models import VideoAnalysis
from sqlalchemy import select

db = SessionLocal()
latest = db.execute(select(VideoAnalysis).order_by(VideoAnalysis.created_at.desc())).scalars().first()
if latest:
    print(f"Testing on video analysis ID: {latest.id}")
    print(f"File path: {latest.file_path}")
    try:
        res = process_video_task(str(latest.id), latest.file_path)
        print("Success! Processed scenes:", len(res["scenes"]))
        print("First few transcript words:", res["transcript"][0]["text"][:50] if res["transcript"] else "none")
    except Exception as e:
        import traceback
        traceback.print_exc()
else:
    print("No recent videos in DB.")
