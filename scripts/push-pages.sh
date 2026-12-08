#!/usr/bin/env bash
# Publishes files to the gh-pages branch, which GitHub Pages serves at
# https://ahmadstatespace.github.io/cdc2026-app/
#
#   scripts/push-pages.sh data <dir>   # replace data/ (live data the phones poll)
#   scripts/push-pages.sh web <dir>    # replace the web app, keeping data/
#
# Run from the repository root (in CI, after actions/checkout). The two modes touch
# different paths, so the data and web workflows can publish independently.
set -euo pipefail

mode=$1
src=$(cd "$2" && pwd)
work=$(mktemp -d)/site
repo=$(pwd)
trap 'git -C "$repo" worktree remove --force "$work" 2>/dev/null || true' EXIT

# Work on a detached checkout so no local branch is tied up between runs.
if git fetch -q --depth 1 origin gh-pages 2>/dev/null; then
  git worktree add -q --detach "$work" FETCH_HEAD
  cd "$work"
else
  git worktree add -q --detach "$work" HEAD
  cd "$work"
  git checkout -q --orphan "pages-new-$$"
  git rm -rqf .
fi
case $mode in
  data)
    rm -rf data && mkdir data && cp -R "$src"/. data/
    ;;
  web)
    find . -mindepth 1 -maxdepth 1 ! -name .git ! -name data -exec rm -rf {} +
    cp -R "$src"/. .
    ;;
  *)
    echo "usage: $0 data|web <dir>" >&2
    exit 2
    ;;
esac
touch .nojekyll # Expo's web build uses _expo/ paths, which Jekyll would hide

git add -A
if git diff --cached --quiet; then
  echo "gh-pages already up to date ($mode)."
  exit 0
fi
git -c user.name="cdc2026-sync" -c user.email="41898282+github-actions[bot]@users.noreply.github.com" \
  commit -q -m "Publish $mode $(date -u +%Y-%m-%dT%H:%MZ)"

# The other workflow may have published in the meantime; its changes never overlap ours.
for attempt in 1 2 3 4; do
  if git push -q origin HEAD:gh-pages; then
    echo "Published $mode to gh-pages."
    exit 0
  fi
  sleep $((attempt * 3))
  git pull -q --rebase origin gh-pages
done
echo "Could not push to gh-pages." >&2
exit 1
