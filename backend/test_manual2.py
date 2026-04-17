import os
import sys
import traceback

from dotenv import load_dotenv
load_dotenv(".env")

from tasks import process_video_task

video_id = "c6ad67f1-a043-470d-b1ab-5ddb5952ce8d"
video_path = "uploads/06b3a77a-29e7-440c-8a95-8383f65681bf.mp4"

print(f"Manually testing: {video_path}")
try:
    res = process_video_task(video_id, video_path)
    print("Success. Found scenes:", len(res["scenes"]))
except Exception as e:
    print("Manual exception:")
    traceback.print_exc()

