ALEX - HIS RECORDED SOUNDS
==========================

Put the sound files of Alex in this folder, with exactly these names.
The game finds them by itself: no code to change. Until a file is here,
the game plays its usual sound for that moment, so nothing is ever silent.

These are sounds from Pixabay (free to use, no credit needed), from the page
https://pixabay.com/sound-effects/search/fantasy%20battle/
Open the page of a sound, press Download, rename the file, put it here.

  file name       moment                                Pixabay sound
  --------------  ------------------------------------  ------------------------------------------------------------
  select.mp3      Alex chosen on the hero screen        "Fantasy sword unsheath SFX - type 01"
                                                        https://pixabay.com/sound-effects/film-special-effects-fantasy-sword-unsheath-sfx-type-01-566457/
  swing_1.mp3     J, first cut                          "swordraw"
                                                        https://pixabay.com/sound-effects/film-special-effects-swordraw-89023/
  swing_2.mp3     J, second cut                         "sworddraw2"
                                                        https://pixabay.com/sound-effects/film-special-effects-sworddraw2-106058/
  swing_3.mp3     J, third cut                          "My Sword Hit 1.wav"
                                                        https://pixabay.com/sound-effects/film-special-effects-my-sword-hit-1wav-89026/
  heavy.mp3       K, the blade splits the ground        "A massive axe impact hitting metal (1)"
                                                        https://pixabay.com/sound-effects/a-massive-axe-impact-hitting-metal-1-450251/
  lance.mp3       U, the lance leaves his hand          "dagger_drawn2"
                                                        https://pixabay.com/sound-effects/film-special-effects-dagger-drawn2-89025/
  counter.mp3     I, he catches a blow                  "Sword Block - The Ballad of Blades"
                                                        https://pixabay.com/sound-effects/film-special-effects-sword-block-the-ballad-of-blades-257226/
  ult_start.mp3   O, he melts into the dark             "Battle Start"
                                                        https://pixabay.com/sound-effects/film-special-effects-battle-start-408410/
  ult_end.mp3     O, the last blow                      "A massive axe impact hitting metal (2)"
                                                        https://pixabay.com/sound-effects/a-massive-axe-impact-hitting-metal-2-450253/
  voice_X.mp3     X, his voice ("Hmm....")              your own recording (none on that page)

Already here (made from Alexander's voice and your scream, a little higher so Alex sounds like himself):
  voice_ohh.mp3   "Ohhh...." when THE REAPER appears
  voice_X.mp3     X, his voice (the same file for now)
  voice_fall.mp3  "Aaaaa" when the ground of the cave breaks
Replace any of them with your own recording (same name) whenever you want.

And one for Alexander, in assets/sounds (not in this folder):
  select_alexander.mp3   Alexander chosen on the hero screen   "Fantasy sword unsheath SFX - type 02"
                         https://pixabay.com/sound-effects/film-special-effects-fantasy-sword-unsheath-sfx-type-02-566458/

A .wav or .ogg works too: then change the end of the name in HERO_FILES (js/02-audio.js).
Too loud or too soft? Change its "volume" (0 to 1) in HERO_FILES. Silence at the start? Raise "start" (seconds).
Alex's dash, his hurt sound and the enemy sounds are the same files as Alexander's.

voice_ohh.mp3   Alex says "Ohhh...." when ORIOS appears in the cave (your own recording, optional).
                Until it is there, a code-made low "oh" is used, never Alexander's voice.

voice_fall.mp3  Alex cries "Aaaaaa" when the ground of the cave breaks under him (your own recording, optional).
                Until it is there, a code-made cry is used, never Alexander's voice.
