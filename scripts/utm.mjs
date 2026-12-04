#!/usr/bin/env node
// UTM link generator for chhatrarana.com.np.
//
//   node scripts/utm.mjs                          print every saved link (Markdown)
//   node scripts/utm.mjs --write                  rewrite docs/utm-links.md
//   node scripts/utm.mjs /writing/my-post instagram story
//                                                 one link: path, source, medium [, campaign] [, content]
//
// Naming scheme lives in lib/utm.ts. Keep everything lowercase.
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..")
const site = "https://chhatrarana.com.np"

export function utm(p, source, medium, campaign, content) {
  const url = new URL(p, site)
  url.searchParams.set("utm_source", source)
  url.searchParams.set("utm_medium", medium)
  url.searchParams.set("utm_campaign", campaign)
  if (content) url.searchParams.set("utm_content", content)
  return url.toString()
}

const slugOf = (p) => p.split("/").filter(Boolean).pop() || "home"

const args = process.argv.slice(2).filter((a) => a !== "--write")
if (args.length) {
  const [p, source, medium, campaign = slugOf(args[0]), content] = args
  if (!source || !medium) {
    console.error("usage: node scripts/utm.mjs <path> <source> <medium> [campaign] [content]")
    process.exit(1)
  }
  console.log(utm(p, source, medium, campaign, content))
  process.exit(0)
}

// Where each link is placed, per platform.
const placements = [
  ["instagram", "bio"],
  ["instagram", "story"],
  ["instagram", "post"],
  ["linkedin", "post"],
  ["linkedin", "profile"],
  ["facebook", "post"],
  ["x", "post"],
  ["whatsapp", "dm"],
  ["github", "profile"],
  ["email", "signature"],
]

const front = (file) => {
  const m = fs.readFileSync(file, "utf8").match(/^---\n([\s\S]*?)\n---/)
  const out = {}
  for (const line of (m?.[1] || "").split("\n")) {
    const i = line.indexOf(":")
    if (i > 0) out[line.slice(0, i).trim()] = line.slice(i + 1).trim()
  }
  return out
}

const dir = path.join(root, "content/writing")
const posts = fs
  .readdirSync(dir)
  .filter((f) => f.endsWith(".md"))
  .map((f) => ({ slug: f.replace(/\.md$/, ""), ...front(path.join(dir, f)) }))
  .sort((a, b) => (b.date || "").localeCompare(a.date || ""))

const projects = [...fs.readFileSync(path.join(root, "lib/content.ts"), "utf8").matchAll(/slug: "([^"]+)"/g)].map((m) => m[1])

const table = (p, campaign) =>
  ["| Platform | Placement | Link |", "|---|---|---|", ...placements.map(([s, m]) => `| ${s} | ${m} | ${utm(p, s, m, campaign)} |`)].join("\n")

const md = `# UTM links

Ready-to-copy links for chhatrarana.com.np. Each one tells Vercel Analytics which platform and placement sent the visit.
Regenerate this file after adding a post or project: \`node scripts/utm.mjs --write\`.
Make a one-off link: \`node scripts/utm.mjs /writing/<slug> instagram story\`.

## Naming scheme

| Parameter | Meaning | Values |
|---|---|---|
| utm_source | Where the link lives | instagram, linkedin, facebook, x, whatsapp, github, email |
| utm_medium | Kind of placement | bio, profile, post, story, dm, share, signature |
| utm_campaign | What the link points to | post or project slug, or home |
| utm_content | Optional, to tell two links in one place apart | e.g. swipe-up, comment, carousel-3 |

Always lowercase, no spaces. The share buttons at the end of every article add \`utm_medium=share\` on their own.

## Not taggable (and no need)

- ChatGPT adds \`utm_source=chatgpt.com\` to links it cites, so it already shows up as its own source.
- Google, Bing, DuckDuckGo and other search engines show under Referrers, not UTM. Search Console has the query detail.
- Instagram and LinkedIn apps often hide the referrer, which is exactly why the links below carry UTM tags.

## Where to see it

Vercel dashboard, project, Analytics. The UTM Parameters panel needs Pro with the Web Analytics Plus add-on. On Hobby, the Referrers panel still shows instagram.com, linkedin.com, chatgpt.com and so on.

## Home

${table("/", "home")}

## Writing

${posts.map((p) => `### ${p.title || p.slug}\n\n${table(`/writing/${p.slug}`, p.slug)}`).join("\n\n")}

## Work

${projects.map((s) => `### ${s}\n\n${table(`/work/${s}`, s)}`).join("\n\n")}
`

if (process.argv.includes("--write")) {
  fs.mkdirSync(path.join(root, "docs"), { recursive: true })
  fs.writeFileSync(path.join(root, "docs/utm-links.md"), md)
  console.log("wrote docs/utm-links.md")
} else {
  console.log(md)
}
