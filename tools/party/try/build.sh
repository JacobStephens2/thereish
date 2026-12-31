#!/bin/bash
# Makes the page where the pack can be tried without a server, in try/site.
set -e
cd "$(dirname "$0")"
rm -rf site && mkdir site
cp -r ../../../priv/static/party/. site/
rm -f site/games/README.md
cp try.css door.js try-needs.js site/ && cp -r shots site/
sed -i 's#<link rel="stylesheet" href="games/games.css">#&\n<link rel="stylesheet" href="try.css">#; s#src="main.js"#src="door.js"#' site/index.html
