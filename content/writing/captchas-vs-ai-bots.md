---
title: Why Captchas Are Losing to AI Bots
card: Why captchas are *losing* to AI bots
heading: Why Captchas Are *Losing* to AI Bots
date: 2026-12-03
tags: Blog, Security, Authentication, Bots, Fraud
stack: Node · Express · Rate limiting · Risk scoring
summary: A learner's walkthrough of what captchas were built for, why AI agents and solver services now get past them, and what a layered, risk-based bot defence looks like instead.
---

I've been writing about the login page all week. First [who you are versus what you can do](/writing/authn-vs-authz), then [why one password is never enough](/writing/what-is-mfa). Both posts quietly assumed something: that the thing typing into the login form is a person.

Often it isn't. A big share of login and signup traffic on popular sites is automated, and the classic defence against that, the captcha, is having a hard time. So this post is me working out why, and what people do instead.

Usual disclaimer: I'm learning this as I go. These are my notes, written the way I wish someone had explained it to me.

## The one-sentence version

A **captcha** is a small test that tries to tell a **human** apart from an **automated program**, and it is struggling because the programs have become very good at passing human tests.

The name is a backronym: Completely Automated Public Turing test to tell Computers and Humans Apart. That last part is the promise. The trouble is that "things computers can't do" keeps shrinking.

## An analogy that made it click for me

Picture a nightclub with a bouncer whose only rule is: "Answer this riddle and you're in."

At first that works. Most troublemakers can't be bothered, and regulars find the riddle mildly annoying but fine. Then three things happen:

1. Someone builds a pocket gadget that answers riddles instantly. **That's AI-assisted solving.**
2. Someone else sets up a stall across the road where, for a few cents, a person will answer your riddle for you over the phone. **That's a human solver farm.**
3. A friend who already got in hands their wristband back over the fence. **That's replaying a solved challenge.**

Meanwhile the regulars still have to answer the riddle every single time, and some of them start going to a different club.

The bouncer isn't wrong to want to keep people out. The problem is that one riddle at the door is the **only** check, and it's the same riddle for everyone.

## What a captcha actually is

Captchas show up wherever a bot could cause damage cheaply: login, signup, password reset, comment boxes, checkout. They come in a few flavours:

- **Text challenges**: type the squiggly letters or numbers you see.
- **Image challenges**: "select every square with a traffic light."
- **Checkbox challenges**: the "I'm not a robot" box, which watches *how* you moved and clicked, not just *that* you clicked.
- **Invisible checks**: no puzzle at all, just a risk score computed in the background.
- **JavaScript challenges**: a quick test of whether the browser behaves like a real browser.

The original bet was simple: give people a task that's easy for a human brain and hard for a script. That bet held for years. It doesn't hold as well now.

## Why captchas became the default

Honestly, I get why every team reached for one. Captchas are:

- **Easy to explain.** "Bots can't read wavy text" fits in one sentence.
- **Easy to add.** Drop a widget onto one form, no redesign of the login flow needed.
- **Visible.** A security team can point at it and say "that's where we stop bots."

That last point is also the weakness. A visible, predictable control is something an attacker can study at leisure: where it appears, how often, whether it can be skipped, solved, reused, or paid for. Once they've figured that out, the captcha stops being a wall and becomes just another step in their script.

## Why bots get past them now

This is the part I found most interesting. A captcha isn't really fighting a single bot. It's fighting a whole economy built around getting past it.

| Bypass method | How it works | Why it hurts the captcha |
|---|---|---|
| AI-assisted recognition | Vision and language models read the image, text, or instruction | "Only humans can read this" is no longer true |
| Human solver services | The challenge is forwarded to a paid worker who solves it in seconds | The captcha becomes a tiny per-request cost, not a barrier |
| Browser automation | Bots drive a real (or convincingly fake) browser | Scripts look like ordinary users clicking through the page |
| Replay | A token from one solved challenge is reused | Weak setups can be passed many times for the price of once |
| Distributed traffic | Requests rotate across many IPs, devices, and networks | Simple per-IP rate limits barely notice |

Here's what the solver-service route looks like from the attacker's side. It reminded me a lot of the phishing relay in my MFA post: someone sitting in the middle passing answers along.

```diagram
 Attacker's bot             Solver service               Your site
      |                            |                          |
      |-- GET /signup ---------------------------------------->|
      |<---------------------------------- page + captcha -----|
      |                            |                          |
      |-- "solve this" ----------->|                          |
      |                     (AI model or a paid human)        |
      |<----------- answer token --|                          |
      |                            |                          |
      |-- POST /signup + token ------------------------------->|
      |<---------------------------------- account created ----|
```

Your site sees a valid token. It has no idea the token was bought.

The unfair part is who pays. A determined attacker pays a fraction of a cent per solve and moves on. A real customer who fails the "select all bicycles" grid twice might just close the tab. **The friction lands on the people you wanted to keep.**

## What modern bots go after

The newer bots, especially ones driven by AI agents, don't just fire off one request really fast. They can follow a multi-step flow, wait a believable amount of time between clicks, react when the page changes, and hand off to other tools. The usual targets are all around identity:

- **Credential stuffing** on login pages, trying leaked email and password pairs from other breaches (the reason I keep banging on about [MFA](/writing/what-is-mfa)).
- **Fake account creation** at signup, for spam, fake reviews, or farming sign-up bonuses.
- **Account takeover** once a stuffed password works.
- **Password reset abuse**, including checking which email addresses have accounts (account enumeration).
- **Scraping** content that sits behind a login.
- **Promo, inventory, and rewards abuse**, like bots buying up limited stock or draining loyalty points.
- **Fake account recovery** attempts that try to talk their way past support flows.

A captcha might slow some of these down. But on its own it can't tell you *why* a request looks suspicious, and that's the information you actually need.

## What works better: layers and risk signals

The shift that made sense to me is this: **stop asking every visitor to prove they're human, and start asking whether this particular interaction looks trustworthy.**

You do that by looking at signals, ideally several at once:

- **Login velocity**: how many accounts are being tried, how fast, from where.
- **Repeated failures** from the same network or device.
- **Automation fingerprints**: headless browser markers, missing browser features, inhumanly consistent timing.
- **IP reputation**: known proxy, hosting provider, or previously abusive ranges.
- **Unusual signup patterns**: hundreds of new accounts with near-identical details.
- **Password reset spikes** for one account or across many.
- **Device and session consistency**: does this session look like the one that logged in five minutes ago?
- **Expected versus observed behaviour**: a user who normally logs in from one city on a laptop suddenly appearing on a new device across the world.

Then you apply **progressive friction**. Low risk sails through. Medium risk gets a small speed bump. High risk gets stopped.

```diagram
  request comes in
        |
        v
  [ collect signals ] -- velocity, IP, device, failures, behaviour
        |
        v
  [ risk score ]
        |
   +----+-------------------+-------------------------+
   |                        |                         |
  low                    medium                     high
   |                        |                         |
 let it through     captcha, rate limit,          block, lock,
 (no friction)      or MFA step-up                 and alert
```

Notice the captcha didn't disappear. It just moved from "everyone, always" to "only the sessions that already look odd." That's a much better use of it.

## What that looks like in code

Here's a deliberately simple sketch of the idea in an Express login route. Real bot detection uses far more signals and usually lives in your identity provider or a dedicated service, but the shape is the same.

```js
// Risk-based friction on login (Node + Express, simplified)
app.post("/login", async (req, res) => {
  const ip = req.ip;
  const { email } = req.body;

  let risk = 0;
  if (await failures.countForIp(ip, "10m") > 20) risk += 40;       // many failures from one IP
  if (await attempts.distinctEmailsForIp(ip, "10m") > 5) risk += 30; // one IP, many accounts
  if (await ipReputation.isKnownBad(ip)) risk += 30;
  if (looksAutomated(req.headers)) risk += 20;                       // headless hints, odd headers
  if (await devices.isNewForUser(email, req.cookies.deviceId)) risk += 10;

  if (risk >= 70) {
    await alerts.raise("login_blocked", { ip, email, risk });
    return res.status(429).json({ error: "Too many attempts. Try again later." });
  }

  if (risk >= 30 && !(await challenge.verify(req.body.challengeToken))) {
    return res.status(401).json({ error: "challenge_required" });  // show a captcha only now
  }

  // ...normal password check, then MFA step-up for anything sensitive
});
```

Things I noticed while writing this:

- The error message for a blocked login is deliberately vague. Saying "this IP is flagged" tells the attacker exactly which knob to turn.
- The captcha is still there, but only for the middle band. Most real users never see it.
- None of this replaces [authentication done properly](/writing/authn-vs-authz). Rate limiting and risk scoring sit **in front of** the password check and **alongside** MFA, not instead of them.

## Captcha versus layered defence, side by side

| | Captcha only | Layered, risk-based |
|---|---|---|
| Who gets friction | Everyone | Mostly suspicious sessions |
| What it looks at | One puzzle answer | Many signals over time |
| Cost to a determined attacker | Low (buy solves) | Higher (must look normal on every signal) |
| Effect on real users | Frustration, drop-off | Mostly invisible |
| Tells you *why* something was blocked | No | Yes, the signals that fired |

## Where to start if you're building this

You don't need a big platform on day one. A sensible order, as far as I can tell:

1. **Rate limit login, signup, and password reset** per IP and per account.
2. **Check new passwords against known breached passwords** so stuffed credentials are less likely to work.
3. **Turn on MFA**, and offer step-up verification for risky logins.
4. **Log and watch** failed logins, reset spikes, and signup bursts, so you notice an attack while it's happening.
5. **Add a captcha only as an adaptive step**, triggered by risk, not shown to everyone.
6. **Consider a dedicated bot detection service.** Most identity providers, CDNs, and WAF vendors now offer one, and they see far more traffic patterns than a single app ever will.

## Quick cheat sheet

| Term | What it means |
|---|---|
| Captcha | A test meant to separate humans from automated programs |
| Solver farm | A paid service (AI or human workers) that solves captchas on demand |
| Credential stuffing | Trying leaked username and password pairs across many sites |
| Account enumeration | Using login or reset responses to learn which accounts exist |
| Risk signal | A clue about whether a request is trustworthy, like IP reputation or velocity |
| Progressive friction | Adding checks only as risk goes up, instead of to everyone |
| Step-up verification | Asking for an extra factor (like MFA) when a session looks risky |

## Key takeaways

- **A captcha is a human-or-bot test**, and it worked when bots were simple scripts.
- **AI models, browser automation, and paid solver services** now get past most static challenges.
- **The friction lands on real users**, while motivated attackers treat solving as a small operating cost.
- **Modern bots target identity flows**: login, signup, password reset, recovery, and anything behind a login.
- **Layered defence beats a single puzzle**: rate limits, risk signals, breached-password checks, MFA, and monitoring.
- **Keep the captcha, but make it adaptive**, shown only when the risk score says a session looks suspicious.

Next I want to look at how browsers and identity providers are trying to prove "a real person is here" without any puzzle at all. If you've built bot defences and think I've got the balance wrong, I'd genuinely like to hear how you did it.

## Reference and further reading

- Auth0 blog, ["Why Traditional Captchas Fail Against Advanced AI Bots"](https://auth0.com/blog/), which I used as the starting point for this post.
- Auth0 blog, ["The future of bot protection: smarter attacks demand a layered approach"](https://auth0.com/blog/the-future-of-bot-protection-smarter-attacks-demand-a-layered-approach/), a related read on layered bot defence.
- OWASP, ["Automated Threats to Web Applications"](https://owasp.org/www-project-automated-threats-to-web-applications/), a vendor-neutral catalogue of the bot attacks mentioned above.
