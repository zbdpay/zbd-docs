<p align="center">
  <a href="https://docs.zbdpay.com">
    <img src="https://avatars.githubusercontent.com/u/54384134?s=200&v=4" height="96" alt="ZBD" />
  </a>
</p>

<h3 align="center">ZBD Docs</h3>

<p align="center">
  Source for <a href="https://docs.zbdpay.com">docs.zbdpay.com</a>
</p>

<p align="center">
  <a href="https://docs.zbdpay.com"><strong>Docs</strong></a> ·
  <a href="https://dashboard.zbdpay.com"><strong>Publisher Portal</strong></a> ·
  <a href="https://status.zbdpay.com"><strong>API Status</strong></a> ·
  <a href="https://zbdpay.com/contact"><strong>Contact ZBD</strong></a>
</p>

## Products

| Product | What it does | Docs | API reference |
| --- | --- | --- | --- |
| Embedded Payouts | Pay creators, sellers, and players from a pool you fund. | [Overview](https://docs.zbdpay.com/embedded-payouts) | [API](https://docs.zbdpay.com/embedded-payouts/apis/overview) |
| Embedded Accounts | Give players a balance they can earn into, spend, send, and cash out. | [Overview](https://docs.zbdpay.com/embedded-accounts) | [API](https://docs.zbdpay.com/embedded-accounts/apis/overview) |
| Embedded Rewards | Add real-money rewards to a Unity mobile game. | [Overview](https://docs.zbdpay.com/embedded-rewards) | [API](https://docs.zbdpay.com/embedded-rewards/send-rewards-api) |

The Bitcoin pages under `bitcoin/` are still in the repo but hidden from the site navigation.

## Repository layout

```
docs.json                Site config: navigation, theme, redirects, SEO
embedded-payouts.mdx     Product landing pages (one per product)
embedded-payouts/        Product pages; API reference pages live in apis/
embedded-accounts/
embedded-rewards/
development-resources/   Guides shared across products
business-operations/     Account and data-protection pages (not in navigation)
bitcoin/                 Legacy Bitcoin docs (hidden)
snippets/                Reusable MDX and JSX snippets
img/                     Images
widget-tab.js / .css     Custom script and styles loaded on every page
```

Pages are MDX. The URL is the file path without the extension, so `embedded-payouts/funding.mdx` is served at `/embedded-payouts/funding`.

## Local development

Install the [Mintlify CLI](https://www.npmjs.com/package/mint) (Node.js 18 or later):

```bash
npm i -g mint
```

Run it from the repository root, where `docs.json` is:

```bash
mint dev
```

The site is served at http://localhost:3000. Before opening a PR, check for broken internal links:

```bash
mint broken-links
```

## Adding or moving a page

1. Create the `.mdx` file with `title` and `description` in its frontmatter.
2. Add its path (without `.mdx`) to the right group in `docs.json` under `navigation`. Pages that aren't in the navigation still build, but they're left out of search, the sitemap, and `llms.txt`.
3. If you rename or remove a page, add an entry to `redirects` in `docs.json` so old links keep working.

## Generated files

Mintlify generates these on every deploy. Don't add them to the repo, or Mintlify will serve the committed copy instead.

- [`/llms.txt`](https://docs.zbdpay.com/llms.txt) and [`/llms-full.txt`](https://docs.zbdpay.com/llms-full.txt): the header comes from `name` and `description` in `docs.json`. Each entry comes from the page's `title` and `description` frontmatter.
- [`/sitemap.xml`](https://docs.zbdpay.com/sitemap.xml): lists every page in the navigation.

## Deployment

Merging to `main` deploys to production. Each PR gets a Mintlify preview link.

## Troubleshooting

- **`mint dev` won't start:** update the CLI with `mint update`, or reinstall it with `npm i -g mint`.
- **A page returns 404 locally:** make sure you're running from the repository root and that the path in `docs.json` matches the file path.
