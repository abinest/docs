import { readFileSync } from 'node:fs'
import { defineConfig } from 'vitepress'

const manifest = JSON.parse(readFileSync(new URL('../versions.json', import.meta.url), 'utf8')) as {
  latest: string
}

// scripts/build-versions.sh sets these per release line; a plain `pnpm dev` or `pnpm build` is main, the latest.
// DOCS_IS_LATEST stays explicit because a release branch's own versions.json still names itself as latest.
const version = process.env.DOCS_VERSION ?? manifest.latest
const branch = process.env.DOCS_BRANCH ?? 'main'
const isLatest = (process.env.DOCS_IS_LATEST ?? 'true') === 'true'
// Overridable so a custom domain only needs DOCS_BASE=/ at build time.
const base = process.env.DOCS_BASE ?? '/'
// Where versions.json and the latest build live; differs from base for /<version>/ builds.
const siteRoot = process.env.DOCS_SITE_ROOT ?? base

export default defineConfig({
  title: 'abinest',
  description: 'Self-hosted project workspace with chat, notifications and a plugin system.',
  lang: 'en-US',
  base,
  cleanUrls: true,
  lastUpdated: true,
  // README.md is the repo's own readme, not a docs page.
  srcExclude: ['README.md'],
  // The link checker does not recognise *.example.env as a static asset, though they live in public/.
  ignoreDeadLinks: [/^\/self-hosting\/[a-z-]+\.example\.env$/],

  head: [
    ['link', { rel: 'icon', type: 'image/svg+xml', href: `${siteRoot}favicon.svg` }],
    ['meta', { name: 'theme-color', content: '#18a058' }],
    // Only the latest line should rank in search results.
    ...(isLatest ? [] : [['meta', { name: 'robots', content: 'noindex' }] as ['meta', Record<string, string>]]),
  ],
  vite: {
    define: {
      __DOCS_VERSION__: JSON.stringify(version),
      __DOCS_SITE_ROOT__: JSON.stringify(siteRoot),
    },
  },
  markdown: { theme: { light: 'github-light', dark: 'github-dark-dimmed' }, lineNumbers: false },

  themeConfig: {
    logo: '/logo.svg',
    outline: { level: [2, 3], label: 'On this page' },
    editLink: { pattern: `https://github.com/abinest/docs/edit/${branch}/:path`, text: 'Edit this page on GitHub' },
    lastUpdated: { text: 'Last updated' },
    docFooter: { prev: 'Previous', next: 'Next' },
    footer: { message: 'Released under the Apache-2.0 License.', copyright: 'abinest' },
    // Add sections here as their first page lands; unwritten pages stay out.
    nav: [
      { text: 'Guide', link: '/guide/what-is-abinest' },
      { text: 'Self-hosting', link: '/self-hosting/requirements' },
      { text: 'Plugins', link: '/plugins/overview' },
      { text: 'Reference', link: '/reference/environment-variables' },
    ],

    sidebar: {
      '/guide/': [
        {
          text: 'Introduction',
          items: [
            { text: 'Overview', link: '/guide/what-is-abinest' },
            { text: 'Concepts', link: '/guide/concepts' },
            { text: 'Architecture', link: '/guide/architecture' },
          ],
        },
      ],
      '/self-hosting/': [
        {
          text: 'Self-hosting',
          items: [
            { text: 'Requirements', link: '/self-hosting/requirements' },
            { text: 'Docker Compose', link: '/self-hosting/docker-compose' },
            { text: 'Docker Swarm', link: '/self-hosting/docker-swarm' },
            { text: 'First admin', link: '/self-hosting/first-admin' },
            { text: 'System settings', link: '/self-hosting/system-settings' },
            { text: 'Upgrading', link: '/self-hosting/upgrading' },
          ],
        },
        {
          text: 'Features',
          items: [
            { text: 'Voice calls', link: '/self-hosting/features/calls' },
            { text: 'Password policy', link: '/self-hosting/features/password-policy' },
            { text: 'Sign-in protection', link: '/self-hosting/features/sign-in-protection' },
            {
              text: 'Email verification and reset',
              link: '/self-hosting/features/email-verification',
            },
            { text: 'Plugins', link: '/self-hosting/features/plugins' },
          ],
        },
      ],
      '/plugins/': [
        {
          text: 'Getting started',
          items: [
            { text: 'Overview', link: '/plugins/overview' },
            { text: 'Quickstart', link: '/plugins/quickstart' },
            { text: 'Manifest', link: '/plugins/manifest' },
            { text: 'Compatibility', link: '/plugins/compatibility' },
          ],
        },
        {
          text: 'Server',
          items: [
            { text: 'definePlugin', link: '/plugins/server/define-plugin' },
            { text: 'Routes', link: '/plugins/server/routes' },
            { text: 'Embeds', link: '/plugins/server/embeds' },
            { text: 'Realtime events', link: '/plugins/server/realtime' },
            { text: 'Host reads', link: '/plugins/server/host-reads' },
          ],
        },
        {
          text: 'Panel',
          items: [
            { text: 'Composer actions', link: '/plugins/panel/composer-actions' },
            { text: 'Embed renderers', link: '/plugins/panel/embeds' },
            { text: 'Room renderers', link: '/plugins/panel/rooms' },
            { text: 'Current user', link: '/plugins/panel/current-user' },
            { text: 'Realtime events', link: '/plugins/panel/realtime' },
            { text: 'Translations', link: '/plugins/panel/i18n' },
          ],
        },
        {
          text: 'Shipping',
          items: [
            { text: 'Packaging', link: '/plugins/packaging' },
            { text: 'Releasing', link: '/plugins/releasing' },
            { text: 'Publishing to the registry', link: '/plugins/publishing-to-registry' },
          ],
        },
      ],
      '/reference/': [
        {
          text: 'Reference',
          items: [
            { text: 'Environment variables', link: '/reference/environment-variables' },
            { text: 'CLI', link: '/reference/cli' },
            { text: 'Packages', link: '/reference/packages' },
          ],
        },
      ],
    },

    socialLinks: [{ icon: 'github', link: 'https://github.com/abinest' }],

    search: { provider: 'local' },
  },
})
