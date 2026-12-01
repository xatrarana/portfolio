---
title: What Is MFA? Why One Password Is Never Enough
card: What is MFA? Why *one password* is never enough
heading: What Is MFA? Why *One Password* Is Never Enough
date: 2026-12-02
tags: Blog, Security, Authentication, MFA, Identity
stack: Node · TOTP · WebAuthn / FIDO2
summary: A learner's walkthrough of multi-factor authentication: the three factors, why two passwords are still one factor, how SMS codes get phished, and what actually stops it.
---

In my [last post](/writing/authn-vs-authz) I spent a few paragraphs on multi-factor authentication and then moved on. That felt wrong, because MFA is the single most useful thing most of us can switch on today. So this one is the deep dive I promised myself.

Same deal as before: I'm still learning this. These are my notes, written the way I wish someone had explained it to me.

## The one-sentence version

**Multi-factor authentication (MFA)** means a system checks **more than one kind of proof** about you before it lets you in, instead of trusting a single password.

That's the whole idea. The interesting part is the phrase "kind of proof", because that is where most of the confusion (mine included) lives.

## An analogy that made it click for me

Think about taking cash out of an ATM.

1. You put your **card** in the machine. That's something you *have*.
2. You type your **PIN**. That's something you *know*.

Now imagine a bank where the card alone was enough. Anyone who picked your wallet up off a cafe table could empty your account. Or a bank where the PIN alone was enough. Anyone who watched you type it once could do the same.

Asking for both means a thief has to pull off two very different kinds of theft: steal a physical object **and** learn a secret. That is MFA in one picture, and banks have been doing it for decades.

## The three factors

Before a system lets you in, it looks for things that are specific to you. Those things are called **authentication factors**, and they fall into three buckets:

| Factor | Plain question | Everyday example | Computing example |
|---|---|---|---|
| Knowledge | Something you **know** | Your bank PIN | Password, PIN, security question |
| Possession | Something you **have** | Your house key | Phone, hardware key, smart card |
| Inherence | Something you **are** | A friend recognising your voice | Fingerprint, Face ID, iris scan |

A few notes I scribbled while learning these:

- **Knowledge** is anything you carry in your head. Passwords are the obvious one, but security questions ("first pet's name?") and ID numbers count too. The weakness is that anything you know can be told, guessed, or leaked.
- **Possession** is about holding a specific object that nobody else holds. When a site texts a code to your phone, it isn't really interested in the code. It wants evidence that you have *that* phone in your hand right now.
- **Inherence** is a property of your body. Humans do this constantly without thinking: a border officer comparing your face to your passport photo is checking inherence. Phones do it with fingerprint readers and face scans.

**MFA** is any login that uses two or more of these. When it's exactly two, people usually call it **two-factor authentication (2FA)** or two-step verification. Three is still MFA, just more of it.

## The trap: two passwords are still one factor

This is the bit that surprised me most, so I'll put it as a quiz.

```text
App A asks for:  password
App B asks for:  password + answer to "What city were you born in?"

Which one uses MFA?
```

My first answer was "App B, obviously, it asks for two things." Wrong. **Neither** of them uses MFA.

Both the password and the security answer live in your head. They're both *knowledge*. An attacker who phishes one can phish the other on the same fake page, or dig the answer out of your social media. App B has two locks on the door, but both open with the same kind of key.

What makes MFA strong is **different factors**, not **more of the same factor**:

```diagram
password + security question   =  know + know      =  1 factor  (not MFA)
password + code from phone     =  know + have      =  2 factors (MFA)
password + fingerprint         =  know + are       =  2 factors (MFA)
phone + fingerprint            =  have + are       =  2 factors (MFA)
```

## Why a password alone isn't enough

With single-factor authentication, the attacker only has to win **once**. Steal the password and the account is theirs. And passwords get stolen in boring, industrial ways:

- **Credential stuffing**: someone takes a list of email and password pairs leaked from one site and tries them on hundreds of others, because people reuse passwords.
- **Phishing**: a convincing fake login page that sends whatever you type to the attacker.
- **Guessing and leaks**: weak passwords, passwords on sticky notes, passwords in old breaches.

With MFA, a stolen password on its own gets the attacker to a second prompt they can't answer. They'd also need your phone, your security key, or your finger. That is a much harder and much more personal crime to commit, which is exactly why it blocks so much automated account takeover.

## Not all MFA is equal

Here's where it gets more nuanced. Any MFA is a big step up from a password alone. But some second factors hold up better than others against a determined attacker.

### How an SMS code gets phished

Cloudflare has written about a real attack on their own staff that shows this nicely. The attackers sent employees text messages linking to a fake copy of the company's single sign-on page. Here's how the trick plays out when someone falls for it:

```diagram
 Victim                  Fake login page (attacker)          Real login page
   |                              |                                |
   |-- types user + password ---->|                                |
   |                              |-- replays user + password ---->|
   |                              |                                |
   |<------------------ real site texts a one-time code -----------|
   |                              |                                |
   |-- types the code ----------->|                                |
   |                              |-- replays the code ----------->|
   |                              |                                |
   |                              |<========= logged in ===========|
```

The attacker never needs your phone. They just sit in the middle and pass along whatever you type, fast enough that the code is still valid. The code did prove possession of the phone; the problem is that **you** were tricked into handing that proof over.

The same relay works for codes from authenticator apps (TOTP). They're better than SMS, because they can't be stolen by hijacking your phone number with a SIM swap, but a human can still type them into the wrong website.

### What stops the relay

A **hardware security key** (a small USB or NFC device using the FIDO2 / WebAuthn standard) works differently. You don't read anything off it and type it somewhere. You plug it in and touch it, and it signs a challenge that is tied to the **real website's address**.

If you're on `login.examp1e.com` instead of `login.example.com`, the key simply won't produce a valid answer for the real site. There's nothing for the attacker to copy and replay. Passkeys and built-in biometrics on modern devices use the same underlying idea.

| Second factor | Stops a stolen password? | Stops a SIM swap? | Stops a real-time phishing relay? |
|---|---|---|---|
| SMS code | Yes | No | No |
| Authenticator app code (TOTP) | Yes | Yes | No |
| Push approval ("Is this you?") | Yes | Yes | Not reliably (people tap Approve) |
| Hardware key / passkey (FIDO2) | Yes | Yes | Yes |

So are security keys "more secure" than one-time codes? Against phishing, yes. But the right choice depends on who you're protecting and what they'll actually use. A team that has SMS codes switched on is still far better off than a team with passwords only.

## What a second factor looks like in code

To make it less abstract, here's roughly what checking an authenticator app code looks like in a Node login flow, after the password check from my last post has already passed.

```js
// Second step of login: verify a 6-digit TOTP code (Node + otplib)
import { authenticator } from "otplib";

app.post("/login/mfa", async (req, res) => {
  const { pendingUserId } = req.session;   // set after the password step
  const user = await db.users.findById(pendingUserId);
  if (!user) return res.status(401).json({ error: "Start the login again" });

  // The secret was shared with the user's app once, via a QR code, at enrolment
  const ok = authenticator.check(req.body.code, user.totpSecret);
  if (!ok) return res.status(401).json({ error: "That code didn't match" });

  delete req.session.pendingUserId;
  const token = signJwt({ sub: user.id, role: user.role, amr: ["pwd", "otp"] });
  res.json({ token });
});
```

Two things I learned while writing this:

- The password step should **not** hand out a real session. It only marks the login as "half done" until the second factor passes.
- The `amr` ("authentication methods references") claim records *how* the user logged in, so other parts of the system can demand MFA for sensitive actions.

## Are there more than three factors?

Some people in security argue for two extra ones:

- **Location**: where you are when you log in. A company whose staff all work in one country might refuse a login from somewhere else.
- **Time**: when you log in, compared with your other logins. If you sign in from one city and then from another continent ten minutes later, one of those is not you. This is often called "impossible travel".

If you count those, four- and five-factor authentication become possible on paper. Honestly, I think of them more as **risk signals and policy rules** than as identity factors, since they don't prove who you are on their own. Either way, they still sit under the MFA umbrella.

There's also a human cost to stacking checks. Make logging in painful enough and people start finding workarounds, like sharing accounts or writing codes down. Security that people route around isn't security.

## How to actually turn it on

**For your own accounts:** go into the security settings of your email, cloud, code hosting and banking accounts and look for "two-factor" or "2-step verification". Prefer a security key or passkey, then an authenticator app, then SMS as the last resort. And save the backup codes somewhere safe, because losing your phone shouldn't mean losing your account.

**For a business:** the cleanest path is to put MFA on the **single sign-on (SSO)** provider rather than on each app. Many apps don't support MFA at all on their own, but if everyone has to pass through one identity provider first, you enforce it in one place and every app behind it benefits. Zero trust access tools build on this by checking identity (and the MFA behind it) on every request, whether someone is in the office or on cafe Wi-Fi.

## Quick cheat sheet

| Term | What it means |
|---|---|
| Authentication factor | A category of proof: know, have, or are |
| Single-factor authentication | Only one category used (usually a password) |
| MFA | Two or more **different** categories |
| 2FA | MFA with exactly two factors |
| OTP / TOTP | One-time code, by SMS or generated by an app every 30 seconds |
| Phishing-resistant MFA | A factor bound to the real site, like FIDO2 keys and passkeys |
| SSO | One login that unlocks many apps, and the best place to enforce MFA |

## Key takeaways

- **MFA = more than one kind of proof**: something you know, have, or are.
- **Different factors, not more of the same.** A password plus a security question is still one factor.
- **A password alone means the attacker only has to win once.** MFA forces them to win twice, in two different ways.
- **Any MFA beats none**, but SMS and app codes can be relayed by a phishing page in real time.
- **Hardware keys and passkeys are phishing resistant** because they're tied to the real site's address.
- **For organisations, enforce MFA at the SSO layer** so every app gets it, even the ones that can't do it themselves.

Next on my list is digging into how passkeys actually work under the hood. If I've got something wrong here, or you have a better analogy than the ATM, I'd really like to hear it.

## Reference and further reading

- Cloudflare Learning Center, ["What is multi-factor authentication (MFA)?"](https://www.cloudflare.com/learning/access-management/what-is-multi-factor-authentication/), which I used as a starting point for this post.
- Cloudflare blog, ["The mechanics of a sophisticated phishing scam and how we stopped it"](https://blog.cloudflare.com/2022-07-sms-phishing-attacks/), the real-world SMS phishing attack described above.
