---
title: Fixing Shadow AI: Every Bot, Script, and Agent Needs an Identity
card: Fixing shadow AI: every bot needs *an identity*
heading: Fixing Shadow AI: Every Bot, Script, and Agent Needs *an Identity*
date: 2026-12-05
tags: Blog, Security, AI, Identity, OAuth, Non-Human Identities
stack: OAuth 2.0 Client Credentials · Node · JWT
summary: A learner's walkthrough of shadow AI and non-human identities: how helpful scripts and agents turn into unowned credentials, and how ownership, least privilege, and short-lived tokens bring them back under control.
---

Here's a confession that will probably sound familiar. A while back I wrote a small script that pulled data from an internal API, sent it to an AI model for a summary, and posted the result to a chat channel. It saved me about an hour a week. I gave it an API key, dropped the key in a `.env` file, and forgot about it.

Months later I realised that script was still running, still holding that key, and nobody but me knew it existed. If I had left the team, it would have kept running with nobody watching it at all. That is shadow AI in one small, very ordinary example.

As usual, I'm still learning this. These are my notes on what shadow AI is, why it is really an identity problem, and what I now do differently.

## The one-sentence version

**Shadow AI** is any AI tool, agent, or integration that runs without the organisation knowing about it or approving it, and the fix starts with one rule: **every actor gets an identity**, whether it is a person or not.

Users, apps, services, bots, scripts, CI jobs, and AI agents. If it can call an API, it should be something you can name, own, limit, and switch off.

## An analogy that made it click for me

Think about an office building with badge access.

Every employee gets a badge with their name on it. Reception knows who issued it, which floors it opens, and when it expires. When someone leaves, their badge is switched off.

Now imagine someone props open the back door with a chair because the badge reader is slow, and a few contractors start using that door. They are doing useful work. Nobody is being malicious. But the building now has a way in that no one controls, no log of who walked through it, and no way to "switch off" a chair.

Shadow AI is the propped open back door. The script or agent is doing something helpful, but it is getting in with a shared key that has no owner, no expiry, and no record.

## What counts as shadow AI?

It is broader than "someone is using an unapproved chatbot." From what I've seen, it usually looks like one of these:

- A team pastes internal data into an AI assistant nobody has reviewed.
- A developer connects a large language model (LLM) to an internal database "just to test something."
- An AI agent gets an API key so it can call internal tools on its own.
- A business team builds an automation in a no-code tool and gives it a service account password.
- A CI pipeline calls an AI service with a token that was copied from someone's laptop.

None of these start with bad intent. They start with someone trying to move faster. The risk shows up later, when that thing quietly has access to sensitive systems and nobody can answer basic questions like "who owns this?" or "what can it reach?"

## What is a non-human identity?

A **non-human identity (NHI)** is an identity that belongs to a system rather than a person. It still has to prove who it is (authentication) and be limited in what it can do (authorization). If those two words feel fuzzy, I wrote about them in [Authn vs. Authz](/writing/authn-vs-authz).

Some common examples:

- Microservices calling each other
- CI/CD pipelines (continuous integration and delivery)
- Deployment tools
- Automation scripts and cron jobs
- API clients
- Chat bots
- AI agents
- Background workers
- Cloud workloads (functions, containers, VMs)

In most environments I've looked at, these outnumber human accounts by a wide margin. They are the quiet workforce of the system. They don't log in through a web page, they don't get MFA prompts, and they rarely show up in the yearly access review. That is exactly why they get forgotten.

## Why shadow AI is an identity problem

When I first heard "shadow AI" I filed it under AI governance: policies, approved tool lists, that kind of thing. That part matters, but the actual damage usually comes through identity and credentials. Here are the risks that kept coming up as I read.

### Secret leakage

API keys and client secrets end up in source code, `.env` files committed by mistake, shared docs, chat messages, and even inside AI prompts. Once a secret is in a prompt or a chat log, you have very little control over where it travels next.

### Over-permissioned access

It is easy to give an agent an admin key because figuring out the exact permission it needs takes time. The agent only needed to read one table, but now it can delete the whole database. With agents that decide their own next step, that gap matters even more.

### Long-lived credentials

A key that never expires is a key that keeps working after the project is cancelled, after the person who made it leaves, and after the workflow changes. The longer a credential lives, the longer an attacker can use it if it leaks.

### Unclear ownership

If no person or team owns an identity, nobody reviews it. Nobody notices when its permissions grow. Nobody gets the alert when it starts behaving strangely.

### Poor offboarding

We are decent at switching off accounts when people leave. We are bad at switching off the script they wrote. The bot keeps running, the token keeps working, and now it belongs to no one.

### Limited logging

If five scripts all share one API key, the logs just say "that key did something." You cannot tell which script, which agent, or which person was behind it.

And all of this gets worse with AI agents specifically, because an agent can call several tools, pull data from several systems, and act much faster than a person clicking around.

## The fix: give every actor its own identity

The pattern I keep coming back to is simple to say:

```diagram
Before:  script A ─┐
         script B ─┼──► one shared API key ──► internal API
         agent C  ─┘     (no owner, no expiry, no scopes)

After:   script A ──► client "report-summary"  ──┐
         script B ──► client "ci-deploy"        ──┼──► auth server ──► short-lived token ──► internal API
         agent C  ──► client "support-agent"    ──┘     (scoped, logged, revocable per client)
```

Each actor gets its own client registration. Each client has a named owner, a narrow set of permissions, and credentials that can be rotated or revoked without breaking everyone else. The API only accepts short-lived tokens, so a leaked token stops being useful quickly.

The standard way machines do this in OAuth 2.0 is the **client credentials flow**.

## How the client credentials flow works

In the normal "log in with..." flow, a human is in the middle approving things. In machine-to-machine (M2M) access there is no human, so the client authenticates as itself.

```diagram
  Agent / script                Authorization server               Internal API
        │                               │                                │
        │ 1. client_id + secret         │                                │
        │    (or a signed assertion)    │                                │
        │ ─────────────────────────────►│                                │
        │                               │ checks client, allowed scopes  │
        │ 2. access token (e.g. 15 min) │                                │
        │ ◄─────────────────────────────│                                │
        │                                                                │
        │ 3. GET /reports   Authorization: Bearer <token>                │
        │ ──────────────────────────────────────────────────────────────►│
        │                                     verifies signature, expiry,│
        │                                     audience, and scope        │
        │ 4. data (or 401 / 403)                                         │
        │ ◄──────────────────────────────────────────────────────────────│
```

A few things I like about this compared to a static API key:

- The secret only goes to the authorization server, never to every API.
- The token that travels around is short-lived and scoped.
- The authorization server logs every token it issues, per client.
- Revoking one client does not break the others.

## A small code example

Here's what requesting a token looks like from a Node script. The endpoint and parameter names follow the OAuth 2.0 spec; some providers also want an `audience` parameter to say which API the token is for.

```js
// get-token.js: request an M2M access token with client credentials
async function getAccessToken() {
  const res = await fetch(process.env.TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "client_credentials",
      client_id: process.env.CLIENT_ID,
      client_secret: process.env.CLIENT_SECRET, // from a vault, not from the repo
      scope: "reports:read",                    // ask only for what you need
      audience: "https://api.internal.example", // some providers require this
    }),
  });

  if (!res.ok) throw new Error(`Token request failed: ${res.status}`);
  const { access_token, expires_in } = await res.json();
  return { token: access_token, expiresAt: Date.now() + expires_in * 1000 };
}

const { token } = await getAccessToken();
const reports = await fetch("https://api.internal.example/reports", {
  headers: { Authorization: `Bearer ${token}` },
});
```

And on the API side, the important part is checking that the token is allowed to do this specific thing, not just that it is valid:

```js
// Express middleware: a valid token is not enough, it needs the right scope
function requireScope(scope) {
  return (req, res, next) => {
    const claims = req.auth; // set earlier by your JWT verification middleware
    if (!claims) return res.status(401).json({ error: "No valid token" });

    const scopes = (claims.scope || "").split(" ");
    if (!scopes.includes(scope)) {
      return res.status(403).json({ error: `Missing scope ${scope}` });
    }
    next();
  };
}

app.get("/reports", requireScope("reports:read"), listReports);
app.delete("/reports/:id", requireScope("reports:delete"), deleteReport);
```

One honest note: the client secret is still a secret. Client credentials does not make secrets disappear, it makes them fewer, centralised, and easier to rotate. Where your platform supports it, stronger options like signed JWT assertions (`private_key_jwt`), mutual TLS, or workload identity federation (where the cloud platform vouches for the workload) can remove the long-lived shared secret completely.

## Finding the shadow AI you already have

You can't secure what you haven't found, so the first real step is an inventory. These are the signals I'd look for:

- OAuth clients or app registrations created recently for "testing" or "agent" work
- Machine-to-machine clients calling internal APIs you didn't expect
- Repeated API calls from automation environments (CI runners, cloud functions, no-code tools)
- Tokens or keys tied to old or cancelled projects
- Secrets sitting in CI/CD variables with no clear owner
- Logs showing background calls to sensitive data at odd hours
- Secret scanning hits in repos for AI provider keys

Once you find one, write it down. I like a small record per identity, because filling it in forces the awkward questions:

```yaml nhi-inventory.yaml
- name: support-agent
  type: ai-agent
  owner: support-platform-team
  purpose: Summarise tickets and draft replies
  auth: client_credentials (private_key_jwt)
  scopes: [tickets:read, drafts:write]
  environment: production
  token_lifetime: 15m
  secret_rotated: 2026-11-20
  review_by: 2027-03-01
```

If you can't fill in `owner` or `purpose`, that's your answer: it either gets an owner this week or it gets switched off.

## Best practices for non-human identities

| Practice | What it means in plain words |
|---|---|
| Assign ownership | Every NHI has a named person or team who answers for it. |
| Least privilege | Grant only the scopes the task needs, per action, not "admin". |
| Prefer short-lived tokens | Exchange credentials for tokens that expire in minutes, not keys that live forever. |
| Avoid static secrets where possible | Use signed assertions, mTLS, or workload identity instead of shared strings. |
| Store secrets in a vault | Never in code, prompts, chat, or shared docs. |
| Rotate on a schedule | Rotation is routine maintenance, not an emergency response. |
| One identity per workload | No shared keys, so logs and revocation are per actor. |
| Log everything | Token issuance, API calls, scope changes, and failures, tied to the client. |
| Automate deprovisioning | When the agent or project is removed, its identity goes with it. |
| Review regularly | Include NHIs in the same access reviews as human accounts. |

## Common risks and the control that fixes each

| Risk | What it looks like | Control |
|---|---|---|
| Secret leakage | API key pasted into a prompt or committed to a repo | Vault, secret scanning, short-lived tokens |
| Over-permissioned access | Agent holds an admin key to read one table | Narrow scopes checked on every endpoint |
| Long-lived credentials | Key from a 2024 pilot still works | Token expiry, scheduled rotation |
| Unclear ownership | Nobody knows who created the client | Required owner field, inventory |
| Poor offboarding | Script keeps running after its author leaves | Lifecycle automation tied to the project |
| Limited logging | Five bots share one key | One identity per workload |

## Cheat sheet

```text
Shadow AI          = AI tools, agents, or integrations running without visibility or approval
NHI                = an identity for a system, not a person (bot, script, agent, service)
M2M                = machine-to-machine access, no human in the loop
Client credentials = OAuth 2.0 grant where a client authenticates as itself to get a token
Scope              = a named permission inside a token, e.g. reports:read
Audience           = which API a token is meant for
Short-lived token  = expires in minutes, so a leak has a small window
private_key_jwt    = client proves itself with a signed JWT instead of a shared secret
Deprovisioning     = removing an identity when its workload is gone

Questions to ask about every bot:
  Who owns it?  What is it for?  What can it reach?  When does its access expire?
  When did it last run?  How would we switch it off?
```

## Key takeaways

- **Shadow AI usually starts with good intent.** Someone wanted to save time. The problem is what gets left behind.
- **It is an identity problem as much as an AI problem.** The damage comes through keys, tokens, and permissions nobody owns.
- **Every actor needs its own identity.** Users, services, scripts, bots, and agents all get named, owned, and scoped.
- **Short-lived, scoped tokens beat long-lived keys.** The OAuth 2.0 client credentials flow is the standard way machines get them.
- **Inventory first.** Find the clients, keys, and tokens you already have, then give each an owner or switch it off.
- **Make the lifecycle automatic.** Rotation, review, and deprovisioning should happen because the system does them, not because someone remembered.

Blocking every new AI tool won't make shadow AI go away; people will just find another back door. What does work is making the front door easy: a quick way to register an agent, get it a scoped identity, and give it an owner. I'm still figuring out the best way to do that in practice, so if you've built something like this, I'd love to hear how.

## Reference and further reading

- Auth0, ["Non-human identity management for shadow AI"](https://auth0.com/intro-to-iam/non-human-identity-management-shadow-ai), which I used as a starting point for this post.
- IETF, [RFC 6749, Section 4.4: Client Credentials Grant](https://datatracker.ietf.org/doc/html/rfc6749#section-4.4).
