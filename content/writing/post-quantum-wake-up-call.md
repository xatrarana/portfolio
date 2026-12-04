---
title: The Post-Quantum Wake-Up Call: What the NSA's Warning Actually Means
card: The post-quantum *wake-up call*
heading: The Post-Quantum *Wake-Up Call*: What the NSA's Warning Actually Means
date: 2026-12-04
tags: Blog, Cryptography, Post-quantum, AI security, News
stack: ML-KEM · ML-DSA · CNSA 2.0 · Risk management
summary: A learner's breakdown of this week's post-quantum news: the NSA's call for immediate migration, the AI-found lattice attack that turned out to be "galactic", why eight tech companies backed a faster switch, and how to think about it as a risk management problem.
---

This week was a strange one to be learning about cryptography. On Monday an AI lab published a quantum attack on the very algorithms we are all supposed to be migrating to. On Wednesday the NSA told everyone running US national security systems to migrate to those same algorithms **immediately**, and eight of the biggest tech companies signed a statement backing it.

If that sounds contradictory, it confused me too. So this post is me untangling it: what happened, what post-quantum encryption actually is, and how I'd weigh it as a risk. As always, I'm learning as I go, and these are my notes written the way I wish someone had explained it to me.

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

## Looking at it as a risk problem

Most of us don't run national security systems, so the useful question isn't "which library do I upgrade?" It's "how much of this risk do we actually carry, and what do we do about it first?" That's a risk management question, so here's how I'd frame it the way a risk register would.

### 1. Is this risk already live for us? Mosca's inequality

The clearest tool I found for this is a simple rule from the cryptographer Michele Mosca. Take three numbers:

- **X**: how many years your data needs to stay confidential (its shelf life).
- **Y**: how many years it will take you to migrate the systems that protect it.
- **Z**: how many years until a quantum computer (or some other breakthrough) can break the cryptography protecting it.

```diagram
  If  X + Y  >  Z   ->  the risk is already live

  |<------------ X: data must stay secret ------------>|
  |<---- Y: time to migrate ---->|
  |<-------------- Z: time until the crypto breaks -------------->|
  now
```

Nobody knows Z. This week is the reason that matters: the NSA is effectively telling us Z may be shorter, or less certain, than we assumed. You don't have to guess Z precisely. If your X plus Y already adds up to ten or fifteen years, the honest conclusion is that the risk is live for that data today, because of harvest now, decrypt later.

### 2. Identify the assets, not just the algorithms

The NSA lists the inventory first for a reason. In risk terms, the inventory is the **asset register** for cryptography. For each entry I'd want to know:

| Field | Why it matters for risk |
|---|---|
| Business process or system | Ties the crypto to something an owner cares about |
| What it protects | Data in transit, data at rest, signatures, firmware, identity |
| Algorithm and key size | RSA, ECC, or already post-quantum |
| Data shelf life (X) | Drives the likelihood of harvest now, decrypt later mattering |
| Who controls it | Us, a vendor, a cloud provider, a hardware maker |
| Migration effort (Y) | A config change, a vendor upgrade, or a hardware replacement |
| Owner | The person accountable for the decision |

The point isn't a perfect list on day one. It's turning "we probably use RSA somewhere" into named entries with owners.

### 3. Assess likelihood and impact separately

It helps to split the two, because the news this week moves them differently.

- **Likelihood** is about the threat. The official line is that there is no immediate, widespread threat, but the advisory's urgent tone, the undisclosed AI discoveries and harvest now, decrypt later all push long-term likelihood up. I'd treat it as low today and rising, with high uncertainty.
- **Impact** is about the asset. Long-lived secrets (health records, legal files, intellectual property, government data, root signing keys) score high. A session cookie that expires in an hour scores low.

```diagram
                    Impact if broken
                  low            high
              +-------------+-------------+
  Data shelf  |  monitor    |  plan now   |
  life long   |             |  (priority) |
              +-------------+-------------+
  Data shelf  |  accept /   |  plan with  |
  life short  |  routine    |  next cycle |
              +-------------+-------------+
```

The top-right box is where a limited budget goes first: long-lived, high-impact data protected by quantum-vulnerable key exchange, and anything that anchors trust for years, like firmware signing and root certificates.

### 4. Choose a treatment for each risk

The four classic options all apply here.

| Treatment | What it looks like for post-quantum risk |
|---|---|
| **Mitigate** | Turn on hybrid post-quantum key exchange where the platform already supports it, and schedule upgrades for the rest |
| **Transfer** | Push the requirement into contracts: require vendors to state their ML-KEM and ML-DSA roadmap, and make post-quantum support a buying criterion, the same way the NSA requires CNSA 2.0 in new purchases |
| **Avoid** | Stop collecting or keeping long-lived sensitive data you don't need. Data you never stored can't be decrypted later |
| **Accept** | Formally accept low-impact, short-lived cases, with a named owner and a review date, instead of leaving them as unknowns |

### 5. Treat third parties as part of the risk

For most organisations, the largest share of cryptography lives in things they didn't build: the CDN, load balancer, VPN, identity provider, HSM, cloud key management, payment providers. That makes this partly a **third-party risk** exercise. The questions I'd put in a vendor review:

- Do you support post-quantum key exchange today, and is it on by default?
- What is your roadmap for post-quantum signatures and certificates?
- Can you change algorithms without replacing hardware?
- How will you notify us if a cryptographic weakness affects your product?

A vendor that can't answer is itself a risk entry.

### 6. Build agility into governance, not just systems

This week showed that the ground under cryptography can move in days. **Crypto agility** is usually described as a technical property, but it is just as much a governance one:

- An approved-algorithms policy that names what is allowed and what is being phased out.
- A clear owner who can make the call when an advisory lands.
- A rehearsed process for changing algorithms, so the first time isn't during an incident.

### 7. Measure progress and report it

A risk you can't measure tends to stall. Simple indicators I'd track and report upward:

- Percentage of inventoried systems with a known algorithm and owner.
- Percentage of external traffic using post-quantum key exchange.
- Number of high-impact, long-shelf-life assets still on quantum-vulnerable crypto.
- Percentage of critical vendors with a documented post-quantum roadmap.

Those line up neatly with what the NSA asks national security systems to track and report, just scaled down.

## Mistakes I'd want to avoid

- **Reading "AI breaks post-quantum crypto" as a reason to pause.** Every expert said the opposite. The lattice attack is galactic. The urgent exposure is still RSA and ECC.
- **Scoring the risk on today's likelihood alone.** Harvest now, decrypt later means the exposure for long-lived data starts when it's recorded, not when it's broken.
- **Treating this as an IT project instead of a business risk.** Without owners and a place in the risk register, migration loses every budget argument to something more visible.
- **Ignoring the supply chain.** Your own systems may be ready while your vendors aren't, and an attacker only needs the weakest link.
- **Aiming for a one-off swap.** The research is moving quickly. The lasting control is the ability to change again, not any single algorithm choice.
- **Letting the new risk crowd out the old ones.** GitGuardian makes the point that leaked private keys are compromised no matter what algorithm they use. Basic key and secret hygiene is still the higher-likelihood risk today.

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
| Crypto agility | Being able to swap algorithms quickly, in both systems and governance |
| Mosca's inequality | If data shelf life plus migration time exceeds time to a break, the risk is already live |

## Key takeaways

- **The NSA's message is "move now", not "panic".** The joint statement says there is no immediate, widespread threat, but the migration can't wait.
- **Anthropic's lattice attack is real maths but not a real-world break.** Experts called its scale galactic, and everyone still recommends ML-KEM and ML-DSA.
- **What the NSA was actually briefed on is still undisclosed**, and it may be about classical algorithms rather than the lattice papers.
- **Harvest now, decrypt later is the reason for urgency.** Data recorded today can be read later if it was protected with RSA or ECC.
- **Key exchange is well on its way, signatures are behind.** Most browser traffic already uses hybrid ML-KEM, but post-quantum certificates aren't publicly available yet.
- **Treat it as a business risk**: use Mosca's inequality to decide what's live, build a crypto asset register with owners, prioritise long-lived high-impact data, and bring vendors into scope. Agility is the real lesson of this week.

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
- Michele Mosca, ["Cybersecurity in an era with quantum computers: will we be ready?"](https://eprint.iacr.org/2015/1075), the source of the X + Y > Z rule.
- NSA, [Post-Quantum Cybersecurity Resources](https://www.nsa.gov/Cybersecurity/Post-Quantum-Cybersecurity-Resources/), including CNSA 2.0.
- NIST, [FIPS 203 (ML-KEM)](https://csrc.nist.gov/pubs/fips/203/final), [FIPS 204 (ML-DSA)](https://csrc.nist.gov/pubs/fips/204/final) and [FIPS 205 (SLH-DSA)](https://csrc.nist.gov/pubs/fips/205/final).
