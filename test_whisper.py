import os
import sys
from dotenv import load_dotenv

load_dotenv("backend/.env")

from openai import OpenAI
import ffmpeg

OPENAI_API_KEY = os.getenv("OPENAI_API_KEY", "")
client = OpenAI(api_key=OPENAI_API_KEY) if OPENAI_API_KEY else None

video_path = "backend/uploads/2f4c9459-c1d9-4fc6-87df-9dfe3fca3e96.mp4"
audio_path = f"{video_path}.mp3"

try:
    print("Extracting audio...")
    (
        ffmpeg.input(video_path)
        .output(audio_path, acodec="libmp3lame", ac=1, ar="16000", audio_bitrate="64k")
        .overwrite_output()
        .run(capture_stdout=True, capture_stderr=True)
    )
    print("Audio extracted.")
except ffmpeg.Error as e:
    print("FFmpeg error:", e.stderr.decode("utf-8"))
    sys.exit(1)

try:
    print("Calling Whisper...")
    with open(audio_path, "rb") as audio:
        response = client.audio.transcriptions.create(
            model="whisper-1",
            file=audio,
            response_format="verbose_json",
            timestamp_granularities=["segment"],
        )
    print("Whisper success:", getattr(response, "text", "No text"))
except Exception as e:
    print("Whisper error:", type(e), str(e))
