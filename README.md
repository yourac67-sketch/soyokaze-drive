# Soyokaze Drive – Guitar Chord Player

A responsive browser-based chord sheet for the 72-bar guitar progression.

## Features
- Play / pause / stop controls
- Load an audio file locally (M4A, MP3, WAV, etc.)
- Tempo-based chord changes (default 112.5 BPM in 4/4)
- Automatic scrolling driven by the playback clock for tighter synchronization
- Adjustable BPM setting and live measure-duration display
- Tap a measure to jump to its calculated start time
- Mobile-friendly layout

## Use
Open the GitHub Pages site, choose the audio file with **音源ファイルを選択**, then press **再生**. The selected audio is read locally by the browser and is not uploaded to the site.

The audio file itself is not included in this repository yet. To make the track available without selecting it each time, add the supplied track as `assets/soyokaze-drive.m4a` and update the player to use that path.
