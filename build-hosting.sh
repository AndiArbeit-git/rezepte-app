#!/bin/sh
# Stellt die Web-App in dist/ für den Deploy zusammen (siehe firebase.json).
# app.js bekommt bei jedem Deploy eine neue Adresse, damit Browser nie eine
# alte app.js aus dem Zwischenspeicher zu einer neuen index.html laden.
set -eu

rm -rf dist
mkdir dist
cp app.js 404.html widget.js dist/
sed "s/src=\"app\.js\"/src=\"app.js?v=$(date +%s)\"/" index.html > dist/index.html
grep -q 'src="app.js?v=' dist/index.html
