#!/usr/bin/env bash
# Stills -> web assets. Brush art is white-on-black; luminance becomes alpha so it sits on any dark page.
set -euo pipefail
A=(-alpha copy -fill white -colorize 100)
mkdir -p pub
magick out/landedLogo@2.png "${A[@]}" -trim +repage -resize 1400x -quality 88 pub/logo.webp
magick out/landedLogo@2.png "${A[@]}" -trim +repage -resize 1400x pub/logo.png
magick out/landedRibbonA@2.png "${A[@]}" -quality 86 pub/ribbon-a.webp
magick out/landedRibbonB@2.png "${A[@]}" -quality 86 pub/ribbon-b.webp
for n in Plane Bars Envelope Glass Bell Pulse; do magick "out/landedSpot$n@2.png" "${A[@]}" -resize 960x -quality 86 "pub/spot-$(echo $n | tr A-Z a-z).webp"; done
magick out/landedMark@2.png "${A[@]}" -resize 512x pub/mark.png
magick out/landedMark@2.png -resize 512x pub/mark-black.png
magick out/landedPlate.png -quality 72 pub/plate.webp
magick out/landedPlate.png -resize 960x -quality 68 pub/plate-960.webp
