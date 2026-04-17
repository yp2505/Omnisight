import os
from dotenv import load_dotenv

load_dotenv("backend/.env")

OPENAI_API_KEY = os.getenv("OPENAI_API_KEY", "")
print("OPENAI_API_KEY:", OPENAI_API_KEY[:10] + "..." if OPENAI_API_KEY else "Empty")

import ffmpeg
import shutil

print("ffmpeg available:", shutil.which("ffmpeg"))
print("ffprobe available:", shutil.which("ffprobe"))

# Try to list files in uploads
import glob
print("Uploads:", glob.glob("backend/uploads/*"))

