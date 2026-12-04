import { siteUrl } from "@/lib/seo"

/**
 * UTM links: how Vercel Analytics learns which platform sent a visit.
 *
 * Naming scheme (keep it lowercase so the dashboard groups rows together):
 *   utm_source   where the link lives: instagram, linkedin, facebook, x, whatsapp, ...
 *   utm_medium   what kind of placement: bio, post, story, share, dm, email
 *   utm_campaign what the link is about: the post or project slug, or "home"
 *   utm_content  optional, to tell two links in the same place apart
 *
 * ChatGPT already adds utm_source=chatgpt.com to links it cites, and search
 * engines show up under Referrers, so neither needs tagging.
 * Generate a ready-to-copy list with: node scripts/utm.mjs
 */
export type Utm = { source: string; medium: string; campaign: string; content?: string }

export function utmUrl(path: string, utm: Utm) {
  const url = new URL(path, siteUrl)
  url.searchParams.set("utm_source", utm.source)
  url.searchParams.set("utm_medium", utm.medium)
  url.searchParams.set("utm_campaign", utm.campaign)
  if (utm.content) url.searchParams.set("utm_content", utm.content)
  return url.toString()
}

/** Share targets for an article, each carrying its own utm_source. */
export function shareLinks(path: string, campaign: string, title: string) {
  const link = (source: string) => encodeURIComponent(utmUrl(path, { source, medium: "share", campaign }))
  const text = encodeURIComponent(title)
  return [
    { label: "LinkedIn", href: `https://www.linkedin.com/sharing/share-offsite/?url=${link("linkedin")}` },
    { label: "X", href: `https://x.com/intent/post?url=${link("x")}&text=${text}` },
    { label: "Facebook", href: `https://www.facebook.com/sharer/sharer.php?u=${link("facebook")}` },
    { label: "WhatsApp", href: `https://wa.me/?text=${text}%20${link("whatsapp")}` },
  ]
}
