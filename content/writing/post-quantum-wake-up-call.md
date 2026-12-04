---
title: The Post-Quantum Wake-Up Call: What the NSA's Warning Actually Means
card: The post-quantum *wake-up call*
heading: The Post-Quantum *Wake-Up Call*: What the NSA's Warning Actually Means
date: 2026-12-04
tags: Blog, Cryptography, Post-quantum, AI security, News
stack: ML-KEM · ML-DSA · CNSA 2.0 · TLS 1.3 · Node
summary: A learner's breakdown of this week's post-quantum news: the NSA's call for immediate migration, the AI-found lattice attack that turned out to be "galactic", why eight tech companies backed a faster switch, and what a normal developer should actually do.
---

This week was a strange one to be learning about cryptography. On Monday an AI lab published a quantum attack on the very algorithms we are all supposed to be migrating to. On Wednesday the NSA told everyone running US national security systems to migrate to those same algorithms **immediately**, and eight of the biggest tech companies signed a statement backing it.

If that sounds contradictory, it confused me too. So this post is me untangling it: what happened, what post-quantum encryption actually is, and what I'd do about it as a developer. As always, I'm learning as I go, and these are my notes written the way I wish someone had explained it to me.

## The one-sentence version

**Post-quantum cryptography (PQC)** is a set of new encryption and signature algorithms designed to stay secure even against a large quantum computer, and this week governments and industry agreed it is time to stop planning the switch and start doing it.

## What happened this week

Here's the timeline as I pieced it together from the coverage.

| Date (2026) | What happened |
|---|---|
| Mid-November | Anthropic tells the security community it has made AI-assisted discoveries in cryptanalysis |
| November 16 | The Cryptography Incident Review Group (CIRG), an independent expert panel, receives the results to assess |
| Monday, November 30 | Anthropic publishes four papers describing a new **quantum** algorithm against the lattice problems under ML-KEM and ML-DSA, and says it has no practical impact on real systems |
| Tuesday, December 1 | Cloudflare publishes "Post-quantum cryptography is still safe", concluding the research does not affect deployed systems |
| Wednesday, December 2 | The NSA urges owners and operators of National Security Systems to immediately accelerate their move to PQC, citing undisclosed discoveries that frontier AI companies reported to the government |
| Wednesday, December 2 | The NSA, CISA and the Office of the National Cyber Director say in a joint statement that the advances "do not present an immediate and widespread threat" |
| Wednesday, December 2 | Amazon, Anthropic, Apple, Cloudflare, Google, Microsoft, OpenAI and Oracle publish a joint statement urging organisations to adopt the NIST PQC standards and "accelerate the migration as soon as possible" |
| Wednesday, December 2 | The UK's NCSC says the lattice work is no threat to deployed standards and keeps its own timeline unchanged |

Two things are worth holding in your head at once. The government says there's **no immediate, widespread threat**. And the same government says **move now**. Both can be true, and the reason why is the most useful thing I learned this week.

## First, why quantum computers matter at all

Almost every secure connection you make today leans on two kinds of public-key maths:

- **RSA**, which is safe because factoring huge numbers is hard.
- **Elliptic-curve cryptography (ECC)**, like the X25519 key exchange and ECDSA signatures, which is safe because the discrete logarithm problem on a curve is hard.

In 1994 Peter Shor showed that a big enough quantum computer could solve **both** of those problems efficiently. Nobody has built that computer yet. But if someone does, RSA and ECC break, and with them most of the key exchanges and signatures on the internet.

Symmetric encryption like AES is in much better shape. The best known quantum speedup against it (Grover's algorithm) roughly halves the effective key strength, so AES-256 is still considered fine. The problem is the **public-key** part: the handshake that sets up the AES key in the first place.

## The analogy that made "harvest now, decrypt later" click

Picture someone photographing every locked letter that passes through the post office. They can't open them today. They just put the photos in a warehouse and wait for the day someone invents a key that opens that kind of lock.

That's **harvest now, decrypt later**. The NSA advisory says it directly: adversaries "are already collecting encrypted information to decrypt once the capabilities become available."

```diagram
  Today                                   Some day
  -----                                   --------
  You send data over TLS (RSA / ECC)
        |
        |  attacker records the traffic
        v
  +--------------------+   stored for years   +---------------------------+
  |  encrypted capture | -------------------> | big quantum computer      |
  +--------------------+                      | recovers the session key  |
                                              +---------------------------+
                                                         |
                                                         v
                                               your old data, in plain text
```

This is why "no immediate threat" and "move now" aren't contradictory. If your data needs to stay secret for ten years, and you're still using quantum-vulnerable key exchange today, the clock started when the attacker hit record, not when the quantum computer gets switched on.

## What the new algorithms are

In August 2024 NIST finalised the first three post-quantum standards. These are the names you'll keep seeing:

| Standard | Old name | What it does | Based on |
|---|---|---|---|
| **ML-KEM** (FIPS 203) | Kyber | Key establishment: agreeing on a shared secret | Module lattices (Module-LWE) |
| **ML-DSA** (FIPS 204) | Dilithium | Digital signatures | Module lattices (Module-LWE and Module-SIS) |
| **SLH-DSA** (FIPS 205) | SPHINCS+ | Digital signatures, a conservative backup | Hash functions |

The important word is **lattice**. Two of the three standards rest on lattice problems, roughly "find a short or close point in a huge multi-dimensional grid when the grid has been disguised". Nobody knows an efficient way to do that, quantum or classical.

The NSA's own suite for national security systems is called **CNSA 2.0**, and it is built on these same algorithms (ML-KEM-1024 and ML-DSA-87 at the strongest settings).

## The AI part: what Anthropic actually found

This is where the headlines got ahead of the facts, so I read the follow-ups carefully.

Anthropic's papers (the main one is titled *Galactic quasi-polynomial quantum algorithms for integral and module lattices*) describe a new **quantum** algorithm for certain module-lattice problems. That's the maths under ML-KEM and ML-DSA, so on paper it's a real result.

In practice, every expert who reviewed it landed in the same place:

- **It needs a quantum computer far beyond anything that exists.** PQShield's CEO said it would need one "far beyond anything that would ever exist in the universe".
- **The speedup only kicks in at absurd sizes.** CIRG called the scale of the attack "galactic", a word cryptographers use for algorithms that are faster in theory but never useful in practice. GitGuardian's write-up notes one step would need about 2^840 copies of a quantum state, when the observable universe has roughly 2^266 atoms.
- **The real parameter sets don't scale the way the attack needs.** Anthropic said the quantum security of the standards would grow more slowly than believed if you scaled them up in a particular way, but ML-KEM and ML-DSA aren't scaled that way. Cloudflare's estimate for the attack on ML-DSA is above 2^1000 operations against a 2^128 target.

So the lattice result is a theoretical crack in the long-term confidence, not a break. Anthropic, Cloudflare, CIRG and the NCSC all said the same thing: **keep migrating to ML-KEM and ML-DSA.** CIRG did add a fair warning, that "it is reasonable to expect that the attack will be improved in the near future."

## So what was the NSA reacting to?

Honestly, nobody outside the briefings knows yet, and I want to be careful here.

The NSA said frontier AI models had solved previously unsolved maths problems with cryptographic implications. It didn't name the affected algorithms, and none of the statements say which company disclosed what.

A few things I noticed while reading:

- **The lattice papers may not be the whole story.** They need a quantum computer. Several commentators read the NSA's wording as pointing at **classical** cryptanalysis, meaning an attack that might not need a quantum computer at all. No official source confirms either way.
- **The tone was unusual.** A UC San Diego cryptographer quoted by Al Jazeera said the "unusually urgent tone" could suggest more concrete concerns. Cloudflare's CEO said the companies had been briefed and that it was "a big deal", without sharing details.
- **This isn't the first AI result.** Back in July, an earlier Anthropic model found an attack on HAWK, a candidate post-quantum signature scheme, and a faster attack on a reduced-round version of AES.
- **Congress wants to know too.** Two House Homeland Security Committee members asked Anthropic and OpenAI for a classified briefing.

My takeaway as a learner: the details are still secret, but the direction is not. If AI can speed up cryptanalysis, then the safety margins we assumed would last decades may shrink faster than planned. The answer is the same either way: get off quantum-vulnerable public-key crypto, and make your systems able to swap algorithms quickly next time.

## What the NSA is actually asking for

The advisory is aimed at National Security Systems, but the list reads like a good checklist for anyone.

1. **Make CNSA 2.0 the priority**, and require it in every new purchase.
2. **Inventory** everywhere public-key encryption, digital signatures and firmware validation are used.
3. **Plan upgrades or replacements** for equipment that can't switch.
4. **Design for crypto agility**, so algorithms can be changed later.
5. **Track and report** quantum-vulnerable systems.
6. **Build quantum resistance into firmware and hardware roots of trust** at purchase time.

And the interim technical steps:

- Move to **TLS 1.3** and turn on post-quantum key exchange where it's available.
- Prepare certificate authorities and trust stores for new algorithms, and reissue certificates that use deprecated ones.
- Apply vendor updates, isolate systems that can't be upgraded, and watch traffic for weak crypto.

## The deadlines, in one table

| Who | Deadline |
|---|---|
| US National Security Systems | New systems must support CNSA 2.0 from 2027, legacy systems phased out by 2030 |
| US federal high-value systems | Post-quantum key establishment by 31 December 2030, signatures by 31 December 2031 |
| NIST, everyone | Quantum-vulnerable algorithms deprecated and removed by 2035, high-risk systems earlier |
| United Kingdom (NCSC) | Discovery and planning by 2028, highest-priority migration by 2031, everything by 2035 |
| Cloudflare (its own network) | Brought its full migration forward from 2029 to 2027 after this week |

## Where we actually are today

The good news surprised me. Post-quantum **key exchange** is already common:

- Cloudflare says about **73% of human traffic** to its network is post-quantum encrypted. Modern browsers already negotiate a hybrid key exchange (X25519 combined with ML-KEM-768) with servers that support it.
- That hybrid approach is the safe bet for now: an attacker has to break **both** the classical and the post-quantum part.

The harder half is **signatures and certificates**:

- GitGuardian's November data showed only about **1%** of private keys it observed were post-quantum, up from 0.1% two years earlier. The rest were RSA and ECC.
- No publicly trusted certificate authority issues post-quantum certificates yet.

So the "harvest now, decrypt later" risk (key exchange) is the part we're furthest along on. Signatures matter less for recorded traffic, because forging a signature later doesn't help you read old data, but they matter a lot for firmware, code signing and anything that needs to be trusted for years.

## What I'd do as a normal developer

Most of us don't run national security systems. Here's the version I'd actually act on.

### 1. Check what your TLS already negotiates

If you have OpenSSL 3.5 or newer, you can ask a server whether it supports the hybrid post-quantum group:

```bash
openssl s_client -connect example.com:443 -groups X25519MLKEM768 </dev/null 2>/dev/null \
  | grep -i "negotiated group"
```

If the handshake fails or shows a different group, that server, or the load balancer or CDN in front of it, isn't offering post-quantum key exchange yet. Often the fix is just upgrading your TLS library or turning on a setting at the edge.

### 2. Build a crypto inventory

You can't migrate what you can't find. The NSA lists this first for a reason. A rough first pass for a codebase can be as simple as a script that flags quantum-vulnerable algorithms:

```js
// crypto-inventory.mjs: a rough first pass, not a full audit.
// Usage: node crypto-inventory.mjs ./src

import { readdir, readFile } from "node:fs/promises"
import { join, extname } from "node:path"

const PATTERNS = [
  { name: "RSA",          re: /\brsa\b|RSA_|RS256|PS256/i },
  { name: "ECDSA / ECDH", re: /\becdsa\b|\becdh\b|ES256|ES384|secp256|prime256v1|P-256/i },
  { name: "Ed25519 / X25519", re: /ed25519|x25519/i },
  { name: "Post-quantum", re: /ml-kem|mlkem|ml-dsa|mldsa|slh-dsa|kyber|dilithium/i },
]

const SKIP = new Set(["node_modules", ".git", ".next", "dist"])
const EXTS = new Set([".js", ".mjs", ".ts", ".tsx", ".py", ".go", ".java", ".yaml", ".yml", ".json", ".conf"])

async function* walk(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    if (SKIP.has(entry.name)) continue
    const path = join(dir, entry.name)
    if (entry.isDirectory()) yield* walk(path)
    else if (EXTS.has(extname(entry.name))) yield path
  }
}

const counts = {}
for await (const file of walk(process.argv[2] ?? ".")) {
  const lines = (await readFile(file, "utf8")).split("\n")
  lines.forEach((line, i) => {
    for (const { name, re } of PATTERNS) {
      if (re.test(line)) {
        counts[name] = (counts[name] ?? 0) + 1
        console.log(`${name.padEnd(18)} ${file}:${i + 1}`)
      }
    }
  })
}
console.table(counts)
```

It will be noisy, and it won't see crypto hidden inside libraries, certificates, HSMs or vendor appliances. But it turns "we probably use RSA somewhere" into a list you can put owners next to.

### 3. Make algorithm choice a setting, not a code change

Crypto agility sounds abstract, but in practice it means not hard-coding algorithm names across fifty files. Keep the choice in one place:

```js
// One place decides which algorithms are allowed.
export const CRYPTO_POLICY = {
  jwtSigning: process.env.JWT_ALG ?? "ES256", // swap when your libraries support a PQ option
  tlsGroups:  ["X25519MLKEM768", "X25519"],   // prefer hybrid, keep a fallback while clients catch up
  minRsaBits: 3072,
}
```

When the next advisory lands, you change a policy file and redeploy, instead of hunting through the codebase under pressure.

### 4. Ask your vendors the question now

For most teams, the biggest crypto lives in things you didn't write: your CDN, load balancer, VPN, identity provider, HSM, database driver. Ask each one when they support ML-KEM for key exchange and ML-DSA for signatures, and put the answers in the inventory.

## Mistakes I'd want to avoid

- **Reading "AI breaks post-quantum crypto" and stopping the migration.** Every expert said the opposite. The lattice attack is galactic. RSA and ECC are still the urgent problem.
- **Waiting for a big quantum computer to appear.** Harvest now, decrypt later means the risk to long-lived data already exists.
- **Rolling your own post-quantum crypto.** Use well-reviewed libraries and the hybrid modes they ship.
- **Treating migration as a one-off swap.** This week showed the ground can move in days. Agility matters more than any single algorithm choice.
- **Forgetting the boring stuff.** GitGuardian makes the point that leaked private keys are compromised no matter what algorithm they use. Secret hygiene still comes first.

## Quick cheat sheet

| Term | What it means |
|---|---|
| PQC | Post-quantum cryptography, algorithms designed to resist quantum attacks |
| Shor's algorithm | The quantum algorithm that breaks RSA and elliptic-curve crypto |
| Harvest now, decrypt later | Recording encrypted traffic today to break it once the tools exist |
| ML-KEM | NIST's lattice-based key establishment standard (formerly Kyber) |
| ML-DSA | NIST's lattice-based signature standard (formerly Dilithium) |
| SLH-DSA | NIST's hash-based signature standard, a conservative backup |
| Hybrid key exchange | Classical plus post-quantum together, for example X25519MLKEM768 |
| CNSA 2.0 | The NSA's quantum-resistant algorithm suite for national security systems |
| Galactic algorithm | Faster in theory, but only at sizes too large to ever matter in practice |
| Crypto agility | Being able to swap algorithms without rewriting your system |

## Key takeaways

- **The NSA's message is "move now", not "panic".** The joint statement says there is no immediate, widespread threat, but the migration can't wait.
- **Anthropic's lattice attack is real maths but not a real-world break.** Experts called its scale galactic, and everyone still recommends ML-KEM and ML-DSA.
- **What the NSA was actually briefed on is still undisclosed**, and it may be about classical algorithms rather than the lattice papers.
- **Harvest now, decrypt later is the reason for urgency.** Data recorded today can be read later if it was protected with RSA or ECC.
- **Key exchange is well on its way, signatures are behind.** Most browser traffic already uses hybrid ML-KEM, but post-quantum certificates aren't publicly available yet.
- **For developers: inventory, enable hybrid TLS, centralise crypto choices, and ask your vendors.** Agility is the real lesson of this week.

I'll be watching for the technical details behind the NSA advisory once they're public, because that will decide whether this week was a warning shot or the start of something bigger. If I've got any of this wrong, I'd genuinely like to know.

## Reference and further reading

- The Hacker News, ["NSA Urges Immediate Post-Quantum Migration"](https://thehackernews.com/2026/12/nsa-urges-immediate-post-quantum.html), the most complete summary of the advisory, the joint statements and the deadlines.
- Breaking Defense, ["NSA urges immediate shift to post-quantum encryption for national security systems"](https://breakingdefense.com/2026/12/nsa-urges-immediate-shift-to-post-quantum-encryption-for-national-security-systems/).
- Al Jazeera, ["Tech giants urge shift to post-quantum encryption after US govt warning"](https://www.aljazeera.com/economy/2026/12/3/tech-giants-urge-shift-to-post-quantum-encryption-after-us-govt-warning).
- The Quantum Insider, ["Leading tech companies back faster shift to post-quantum cryptography"](https://thequantuminsider.com/2026/12/03/leading-tech-companies-back-faster-shift-to-post-quantum-cryptography/).
- MIT Technology Review, ["Anthropic's bombshell cryptography breakthrough is kind of fine, actually"](https://technologyreview.com/2026/12/01/1150237/anthropics-bombshell-cryptography-breakthrough-is-kind-of-fine-actually).
- Cloudflare, ["Post-quantum cryptography is still safe"](https://blog.cloudflare.com/pq-is-still-safe/).
- GitGuardian, ["Post-quantum cryptography, Anthropic and the NSA"](https://blog.gitguardian.com/post-quantum-cryptography-anthropic-nsa/), with useful data on how few keys are post-quantum today.
- Cryptography Incident Review Group, [statement on the lattice results](https://cirg.org/statements/1/).
- NSA, [Post-Quantum Cybersecurity Resources](https://www.nsa.gov/Cybersecurity/Post-Quantum-Cybersecurity-Resources/), including CNSA 2.0.
- NIST, [FIPS 203 (ML-KEM)](https://csrc.nist.gov/pubs/fips/203/final), [FIPS 204 (ML-DSA)](https://csrc.nist.gov/pubs/fips/204/final) and [FIPS 205 (SLH-DSA)](https://csrc.nist.gov/pubs/fips/205/final).
