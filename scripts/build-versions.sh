#!/usr/bin/env bash
# Builds every supported docs line into one static site:
#   <root>            main, the latest version
#   <root><version>/  older release lines, from release/<version>
#   <root>next/       the unreleased line, from next, when versions.json sets "next": true
# versions.json on main is the single source of truth for which lines exist.
#
# Usage: DOCS_SITE_ROOT=/docs/ scripts/build-versions.sh [out-dir]
set -euo pipefail

repo="$(git rev-parse --show-toplevel)"
cd "$repo"

site_root="${DOCS_SITE_ROOT:-/}"
out="$(mkdir -p "${1:-.vitepress/dist-site}" && cd "${1:-.vitepress/dist-site}" && pwd)"
latest="$(node -p "require('./versions.json').latest")"
versions="$(node -p "require('./versions.json').versions.join(' ')")"
worktrees="$(mktemp -d)"
trap 'git worktree prune; rm -rf "$worktrees"' EXIT

rm -rf "${out:?}"/*

build() {
  local dir="$1" version="$2" base="$3" branch="$4" is_latest="$5" dest="$6"
  echo "::group::Build $version from $branch -> $base"
  (
    cd "$dir"
    pnpm install --frozen-lockfile
    DOCS_VERSION="$version" DOCS_BASE="$base" DOCS_SITE_ROOT="$site_root" \
      DOCS_BRANCH="$branch" DOCS_IS_LATEST="$is_latest" pnpm build
  )
  mkdir -p "$dest"
  cp -R "$dir/.vitepress/dist/." "$dest/"
  echo "::endgroup::"
}

resolve_ref() {
  local branch="$1" ref
  for ref in "origin/$branch" "$branch"; do
    if git rev-parse --verify --quiet "$ref^{commit}" >/dev/null; then
      echo "$ref"
      return
    fi
  done
  local auth=()
  if [[ -n "${DOCS_GIT_TOKEN:-}" ]]; then
    auth=(-c "http.extraheader=Authorization: Basic $(printf 'x-access-token:%s' "$DOCS_GIT_TOKEN" | base64 | tr -d '\n')")
  fi
  git ${auth[@]+"${auth[@]}"} fetch --quiet --depth=1 origin "+refs/heads/$branch:refs/remotes/origin/$branch" >&2
  echo "origin/$branch"
}

build "$repo" "$latest" "$site_root" main true "$out"

for v in $versions; do
  [[ "$v" == "$latest" ]] && continue
  branch="release/$v"
  ref="$(resolve_ref "$branch")"
  git worktree add --detach "$worktrees/$v" "$ref" >/dev/null
  build "$worktrees/$v" "$v" "$site_root$v/" "$branch" false "$out/$v"
done

if [[ "$(node -p "require('./versions.json').next === true")" == "true" ]]; then
  ref="$(resolve_ref next)"
  git worktree add --detach "$worktrees/next" "$ref" >/dev/null
  build "$worktrees/next" next "${site_root}next/" next false "$out/next"
fi

cp versions.json "$out/versions.json"
echo "Site written to $out"
