#!/usr/bin/env bash
# Cuts the app's sounds (assets/sounds) from the original recordings in sound-sources/, which is
# not in git because of its size. Where each recording comes from: assets/sounds/CREDITS.md.
# Needs ffmpeg and python3. Run from the project root: bash scripts/make-sounds.sh
#
# File names become Android resource names for the notification sound, so they may only
# contain lower-case letters, digits and underscores.
set -euo pipefail
SRC=sound-sources
OUT=assets/sounds
TMP=$(mktemp -d)
trap 'rm -rf "$TMP"' EXIT

calc() { python3 -c "print(round($1, 3))"; }
levels() { ffmpeg -hide_banner -i "$1" -af ebur128=peak=sample -f null - 2>&1; }

# bell <name> <source> <start s> <length s> <fade-out s>
# One strike. All bells get the same loudest moment (-15 LUFS), unless that would clip.
bell() {
  ffmpeg -loglevel error -y -ss "$3" -t "$4" -i "$SRC/$2" \
    -af "highpass=f=40,afade=t=in:d=0.004,afade=t=out:st=$(calc "$4-$5"):d=$5:curve=qsin" -ar 44100 "$TMP/a.wav"
  local log loudest peak gain
  log=$(levels "$TMP/a.wav")
  loudest=$(grep -oE " M: *-?[0-9.]+" <<<"$log" | sed 's/.*M: *//' | sort -g | tail -1)
  peak=$(grep "Peak:" <<<"$log" | tail -1 | awk '{print $2}')
  gain=$(calc "min(-15-($loudest), -1.5-($peak))")
  ffmpeg -loglevel error -y -i "$TMP/a.wav" -af "volume=${gain}dB" -c:a libmp3lame -q:a 2 -map_metadata -1 "$OUT/$1.mp3"
  echo "$1: ${gain} dB"
}

# ambient <name> <source> <start s> <length s> <blend s>
# The recording's end is blended into its start, so it repeats without a seam. All at -20 LUFS;
# the limiter only catches stray splashes.
ambient() {
  ffmpeg -loglevel error -y -ss "$3" -t "$(calc "$4+$5")" -i "$SRC/$2" -af "highpass=f=40" -ar 44100 -ac 2 "$TMP/a.wav"
  ffmpeg -loglevel error -y -i "$TMP/a.wav" -filter_complex "
    [0]asplit=3[a][b][c];
    [a]atrim=$4:$(calc "$4+$5"),asetpts=PTS-STARTPTS,afade=t=out:d=$5:curve=qsin[tail];
    [b]atrim=0:$5,asetpts=PTS-STARTPTS,afade=t=in:d=$5:curve=qsin[head];
    [tail][head]amix=2:normalize=0[blend];
    [c]atrim=$5:$4,asetpts=PTS-STARTPTS[rest];
    [blend][rest]concat=n=2:v=0:a=1" "$TMP/b.wav"
  local loudness gain
  loudness=$(levels "$TMP/b.wav" | grep "I:" | tail -1 | awk '{print $2}')
  gain=$(calc "-20-($loudness)")
  ffmpeg -loglevel error -y -i "$TMP/b.wav" -af "volume=${gain}dB,alimiter=limit=0.84:level=0" -c:a libmp3lame -b:a 128k -map_metadata -1 "$OUT/$1.mp3"
  echo "$1: ${gain} dB"
}

bell singing_bowl singing-bowl-1.ogg 0.17 12.5 7
bell large_gong chinese-gong-finish-session.wav 13.44 15.2 5
bell deep_gong gong-or-bell-vibrant.ogg 14.20 15.6 4
bell soft_gong gong-or-bell-vibrant.ogg 0.26 13.6 4
bell temple_bell ghanta-leather-mallet.wav 1.79 6 3
bell small_bell striking-a-bell-15cm.ogg 46.29 12 4

ambient sea_waves "WATRWave_Sea waves (ID 0698)_BigSoundBank.com.wav" 1 155 8
ambient brooklet "WATRFlow_Brooklet (ID 0864)_BigSoundBank.com.wav" 1 76 6
ambient small_stream "WATRFlow_Small stream (ID 0823)_BigSoundBank.com.wav" 1 88 6
ambient mountain_stream_1 "WATRFlow_Mountain stream 3 (ID 2756)_BigSoundBank.com.wav" 2 120 6
ambient mountain_stream_2 "WATRFlow_Mountain stream 7 (ID 3222)_BigSoundBank.com.wav" 2 120 6
ambient waterfall "WATRFlow_Small waterfall 2 (ID 0219)_BigSoundBank.com.wav" 0.5 38 6
ambient small_dam "WATRFall_Small dam (ID 0871)_BigSoundBank.com.wav" 1 62 6
ambient wind "WINDInt_Wind from inside 1 (ID 1714)_BigSoundBank.com.wav" 1 104 7
