# abinest docs

Source of the abinest documentation site, built with [VitePress](https://vitepress.dev) and published with GitHub Pages.

## Develop

```sh
pnpm install
pnpm dev       # http://localhost:5173/docs/
pnpm build     # outputs .vitepress/dist
pnpm preview
```

The site is served under `/docs/`. Set `DOCS_BASE=/` to build for a custom domain.

## Deploy

Pushes to `main` build and deploy the site through [deploy.yml](.github/workflows/deploy.yml). Pull requests only build, which also catches dead links.

## License

[Apache-2.0](LICENSE)
