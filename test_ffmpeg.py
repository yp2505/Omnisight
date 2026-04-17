import ffmpeg
import shutil

print("ffmpeg path:", shutil.which("ffmpeg"))
try:
    print(ffmpeg.probe("backend/uploads/video.mp4")) # Is there a video there?
except Exception as e:
    print("Error:", e)
