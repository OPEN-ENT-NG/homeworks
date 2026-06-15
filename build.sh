#!/bin/bash

export USER_UID=${USER_UID:-1000}
export GROUP_GID=${GROUP_GID:-1000}

# Copy the built React frontend into the backend resources packaged in the jar:
# assets are served at /homeworks/public, the index.html is the view rendered by HomeworksController.
RESOURCES=./backend/src/main/resources
copyStatic() {
  echo "[build] Copy frontend assets into backend resources..."
  rm -rf "$RESOURCES/view" "$RESOURCES/public"
  mkdir -p "$RESOURCES/public" "$RESOURCES/view"
  cp -R ./frontend/dist/public/* "$RESOURCES/public/"
  cp ./frontend/dist/index.html "$RESOURCES/view/"
  cp "$RESOURCES/view-src/homeworks-explorer.html" "$RESOURCES/view/"
  cp -R "$RESOURCES/view-src/notify" "$RESOURCES/view/notify"
}

build() {
  echo "[build] Build project..."
  docker compose run --rm -u "$USER_UID:$GROUP_GID" -e NPM_TOKEN=$NPM_TOKEN node sh -c "pnpm clean && pnpm install:prod && pnpm build:prod"
  copyStatic
}

for param in "$@"
do
  case $param in
    build) build ;;
    copyStatic) copyStatic ;;
    *) echo "Invalid argument: $param" ;;
  esac
  if [ ! $? -eq 0 ]; then
    exit 1
  fi
done
