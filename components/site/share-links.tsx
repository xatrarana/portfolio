"use client"

import { useState } from "react"
import { shareLinks, utmUrl } from "@/lib/utm"

/** Share row for an article. Every link carries UTM tags so visits it brings back show per platform in Vercel Analytics. */
export function ShareLinks({ path, campaign, title }: { path: string; campaign: string; title: string }) {
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(utmUrl(path, { source: "copy", medium: "share", campaign }))
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {}
  }
  return (
    <div className="share" aria-label="Share this article">
      <span className="share-label">Share</span>
      {shareLinks(path, campaign, title).map((s) => (
        <a key={s.label} href={s.href} target="_blank" rel="noopener noreferrer">
          {s.label}
        </a>
      ))}
      <button type="button" onClick={copy}>
        {copied ? "Copied" : "Copy link"}
      </button>
    </div>
  )
}
