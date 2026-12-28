# Lesson videos
17 of the 20 lessons have a video in the app; lessons 13 (non-aqueous fluids), 14 (testing it) and 20 (brines) have none yet. The folders and files keep their old numbers: `lesson13` to `lesson17` belong to lessons 15 to 19 of the app. To change one: put `videos/<file>.mp4` and `videos/<file>.jpg` beside `index.html`, fill `videos` of the lesson (`name`, `file`, `time`, `mb`), and add the picture to `FILES` in `sw.js`.
Make the app copy small: `ffmpeg -i full.mp4 -c:v libx264 -preset fast -crf 34 -pix_fmt yuv420p -g 240 -c:a aac -b:a 56k -ac 1 -movflags +faststart videos/lesson1.mp4`.
- `engine.js`: the drawing parts used by every lesson (well, rock, labels, captions, side strip).
- `kit.js`: ready pictures for lessons 3 to 17 (cards, tables, charts, hole, rock, icons). A lesson file holds only its own scenes, and its times follow the sentences: `r(t, part, sentence)`.
- `get.py`: fetches the voice, joins the parts, finds the sentence times and writes `tim.js`. The voice does not say the part numbers; `get.py` puts an empty first sentence in each numbered part, so the scenes keep their places and the number stays on the screen.
- `pause.py lesson10 2.0 a-b ...`: makes the pauses between the parts equal, for a voice that runs two parts together.
- `lesson1/script.txt`: the spoken text. `voice.mp3`: the generated voice. `lesson.js`: the scenes.
- `align.py script.txt voice.mp3 tim.json`: finds the start and end of every sentence. `tim.js` is `window.TIM=` + that file.
- `node shots.js lesson1 out.png 3 10 20 30`: pictures at 10, 20 and 30 seconds, to check by eye.
- `node render.js lesson1 0 4` ... `3 4`: four video parts. Join them with ffmpeg and add the voice.
The user watches every video and approves it before it goes into the app.
Mud must always go down inside the pipe and up the annulus.
