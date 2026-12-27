# Lesson videos (not in the app yet)
- `engine.js`: the drawing parts used by every lesson (well, rock, labels, captions, side strip).
- `lesson1/script.txt`: the spoken text. `voice.mp3`: the generated voice. `lesson.js`: the scenes.
- `align.py script.txt voice.mp3 tim.json`: finds the start and end of every sentence. `tim.js` is `window.TIM=` + that file.
- `node shots.js lesson1 out.png 3 10 20 30`: pictures at 10, 20 and 30 seconds, to check by eye.
- `node render.js lesson1 0 4` ... `3 4`: four video parts. Join them with ffmpeg and add the voice.
Mud must always go down inside the pipe and up the annulus.
