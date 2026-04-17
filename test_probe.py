import ffmpeg
import glob
import os

uploads = glob.glob("backend/uploads/*.mp4")
uploads.sort(key=os.path.getmtime, reverse=True)
if not uploads:
    print("No uploads.")
else:
    latest = uploads[0]
    print(f"Testing {latest}")
    try:
        probe = ffmpeg.probe(latest)
        print("Probe Success. Duration:", probe["format"].get("duration"))
    except Exception as e:
        print("Probe error:", type(e), str(e))
        if hasattr(e, 'stderr'):
            print(e.stderr.decode('utf-8', errors='ignore'))
