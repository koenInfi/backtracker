#!/bin/bash
set -e

# Globals and script vars
APIKEY=$(cat apiKey)
BASEURL="https://infinibattle.infi.nl"
ZIP_PATH="$(dirname "$0")/publish.zip"
SCRIPT_DIR="$(dirname "$0")"

# Remove old zip file, if any
if [ -f "$ZIP_PATH" ]; then
    rm "$ZIP_PATH"
fi

# Zip all top-level files/folders except the zip file itself
cd "$SCRIPT_DIR"
zip -r "$ZIP_PATH" . -x './publish.zip' -x './.venv/*' -x './.git/*' -x './.idea/*'

# Upload new zip file as a form field (like PowerShell's UploadFile)
UPLOAD_URL="$BASEURL/api/uploadBot/$APIKEY"
echo "Uploading $ZIP_PATH to $UPLOAD_URL ..."
curl -s -w "\nHTTP status: %{http_code}\n" -F "file=@$ZIP_PATH" "$UPLOAD_URL"
