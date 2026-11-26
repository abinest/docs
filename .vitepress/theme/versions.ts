export interface VersionsManifest {
  latest: string
  versions: string[]
  // Publishes the `next` branch, the unreleased line, at <root>next/.
  next?: boolean
}

export const NEXT_VERSION = 'next'

export const currentVersion = __DOCS_VERSION__
export const siteRoot = __DOCS_SITE_ROOT__

let manifest: Promise<VersionsManifest | null> | undefined

// Fetched at runtime from the site root rather than baked in, so builds of older lines
// list versions released after them without being rebuilt.
export function loadManifest(): Promise<VersionsManifest | null> {
  manifest ??= fetch(`${siteRoot}versions.json`)
    .then((res) => (res.ok ? (res.json() as Promise<VersionsManifest>) : null))
    .catch(() => null)
  return manifest
}

export function versionBase(version: string, latest: string | undefined): string {
  return version === latest ? siteRoot : `${siteRoot}${version}/`
}
