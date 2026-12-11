ORIOS - HIS RECORDED SOUNDS (optional)
======================================

Every sound of ORIOS is already made by the game's code, so he is never silent.
To use a real recording instead, put a file here with exactly one of these names.
The game finds it by itself (the list is EXTRA_FILES in js/02-audio.js).

  file name    moment                                   search on pixabay.com/sound-effects
  -----------  ---------------------------------------  ------------------------------------
  laugh.mp3    his laugh (the entrance and at random)   "evil laugh", "ghost laugh", "demon laugh"
  quake.mp3    the cave shakes before he comes          "earthquake rumble", "cave rumble"
  spawn.mp3    the moment he rises out of the rift      "ghost scream", "monster roar"
  dash.mp3     his dash                                 "ghost whoosh", "dark whoosh"
  land.mp3     he lands after a jump                    "heavy impact", "ground slam"

Too loud or too soft? Change its "volume" (0 to 1) in EXTRA_FILES.
Silence at the start of the file? Raise its "start" (seconds).

music.mp3 is his music: it starts when he appears and loops. To use another one, put it here
with this name (or change BOSS_MUSIC in js/02-audio.js).
