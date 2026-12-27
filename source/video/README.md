# Lesson videos
Lesson 1 is in the app. To add one: put `videos/<file>.mp4` and `videos/<file>.jpg` beside `index.html`, fill `videos` of the lesson (`name`, `file`, `time`, `mb`), and add the picture to `FILES` in `sw.js`.
Make the app copy small: `ffmpeg -i full.mp4 -c:v libx264 -preset fast -crf 34 -pix_fmt yuv420p -g 240 -c:a aac -b:a 56k -ac 1 -movflags +faststart videos/lesson1.mp4`.
- `engine.js`: the drawing parts used by every lesson (well, rock, labels, captions, side strip).
- `lesson1/script.txt`: the spoken text. `voice.mp3`: the generated voice. `lesson.js`: the scenes.
- `align.py script.txt voice.mp3 tim.json`: finds the start and end of every sentence. `tim.js` is `window.TIM=` + that file.
- `node shots.js lesson1 out.png 3 10 20 30`: pictures at 10, 20 and 30 seconds, to check by eye.
- `node render.js lesson1 0 4` ... `3 4`: four video parts. Join them with ffmpeg and add the voice.
Lesson 2: script and scenes are ready, `tim.js` holds estimated times. Still to do: voice (3,199 credits), `align.py`, render.
Mud must always go down inside the pipe and up the annulus.
