---
title: Authn vs. Authz: Who Are You, and What Are You Allowed to Do?
card: Authn vs. Authz: *who are you*, and what can you do?
heading: Authn vs. Authz: *Who Are You*, and What Are You Allowed to Do?
date: 2026-12-02
tags: Blog, Security, Authentication, Authorization, OAuth, Backend
stack: Node · Express · JWT · OAuth / OIDC
summary: A learner's walkthrough of authentication and authorization, with analogies, code, and a cheat sheet.
---

Quick confession before we start: I'm learning this too. For a long time I used "auth" as one big blurry word for "the login stuff." Then I hit my first `403 Forbidden` on an API where I was *definitely* logged in, and I realised "auth" is really two different jobs wearing the same short name.

So this post is me writing down what I've figured out, in the way I wish someone had explained it to me. If you're also new to this, let's learn it together.

## The one-sentence version

- **Authn (authentication)** answers: **"Who are you?"**
- **Authz (authorization)** answers: **"What are you allowed to do?"**

That's it. Everything else in this post is detail on those two questions. Both are pieces of a bigger area called **identity and access management (IAM)**, which is just the fancy name for "managing who people are and what they can touch."

## An analogy that made it click for me

Picture a hotel.

1. You walk up to the front desk and show your passport. The receptionist checks that your face matches the photo and that you have a booking. **That's authentication.** They now know *who* you are.
2. They hand you a key card. That card opens **room 412, the gym, and the pool**, but not room 413 and not the staff kitchen. **That's authorization.** It decides *where you can go*.

Notice the order: the hotel can't decide which rooms you get until it knows who you are. Authn almost always comes first, and authz builds on top of it.

## Part 1: Authentication (authn)

Authentication is about proving an identity. The "someone" could be a person, but it could also be a phone, a server, or an IoT sensor. The goal is the same: don't hand data to the wrong party.

Here are the common ways systems check that you are who you say you are.

### Username + password

The classic. You type a username and a secret, the server compares it against what it has stored (hopefully a salted hash, never the plain password), and if it matches, you're in.

It's not only for humans, either. Plenty of APIs authenticate a client with a key or a username/password pair.

```js
// A simplified login handler (Node + bcrypt)
app.post("/login", async (req, res) => {
  const { email, password } = req.body;
  const user = await db.users.findByEmail(email);

  // Compare against the stored hash, never the raw password
  const ok = user && (await bcrypt.compare(password, user.passwordHash));
  if (!ok) return res.status(401).json({ error: "Invalid email or password" });

  const token = signJwt({ sub: user.id, role: user.role });
  res.json({ token });
});
```

The weak spot: passwords get reused, guessed, phished, and leaked. Which leads to...

### Multi-factor authentication (MFA / 2FA)

MFA means asking for **more than one kind of proof**. The usual categories are:

- **Something you know**: a password or PIN
- **Something you have**: your phone, a hardware key
- **Something you are**: a fingerprint or face

**2FA** is just MFA with exactly two factors, and it's the most common setup. The "something you have" part usually comes as a token:

- **Soft tokens**: a one-time code from an authenticator app or (less safely) an SMS.
- **Hard tokens**: a physical device like a USB security key.

The point is simple: if someone steals your password, they *still* can't get in without your second factor. That one extra step blocks a huge amount of account takeovers.

### Public key certificates (TLS and mTLS)

This one took me the longest to get. The idea: each party has a **key pair**. The private key stays secret; the public key can be shared. If you can prove you hold the private key that matches a trusted public key (via a certificate), you've proven who you are, without ever sending a secret over the wire.

You use this every day without noticing. When your browser opens an `https://` site, the server shows a certificate, and **TLS** uses public key cryptography to confirm the server really is that site. That's the server authenticating *to you*.

**Mutual TLS (mTLS)** flips it both ways: the client also presents a certificate, so **both sides authenticate each other**. You'll see this between microservices, for API clients, and for IoT devices, where there's no human around to type a password.

```diagram
Normal TLS:   Browser  ──"prove you're bank.com"──▶  Server ✅
Mutual TLS:   Client   ◀──"prove who you are too"──  Server ✅ ✅
```

It's more work to set up (certificates need issuing, rotating, revoking), but when done right it's very strong.

### Biometrics

Fingerprint readers, Face ID, iris scans. The system compares a physical trait against what it has on record for you. This only works for humans, obviously (your API client doesn't have a thumb), and it's usually used as one factor inside MFA rather than on its own.

## Part 2: Authorization (authz)

Once the system knows who you are, the next question is: **what can you see and do?**

Think about online banking. After you log in, you can see *your* balance and *your* transactions. You can't see your neighbour's. But a bank manager might be allowed to view any customer's account. Same login system, very different permissions.

Or at work: being a verified employee doesn't mean you can open the payroll spreadsheet. Unless you're in HR or finance, that's off limits.

The things you're allowed to do are usually called **permissions** (or **privileges**). Here are the main ways systems decide them.

### Role-based access control (RBAC)

Give each user one or more **roles**, and give each role a set of permissions. You manage roles, not individual people. This is probably the first model you'll build, and it covers a lot of apps.

```js
const permissions = {
  viewer: ["post:read"],
  editor: ["post:read", "post:write"],
  admin:  ["post:read", "post:write", "post:delete", "user:manage"],
};

function can(user, action) {
  return user.roles.some((role) => permissions[role]?.includes(action));
}

can({ roles: ["editor"] }, "post:delete"); // false
```

### Attribute-based access control (ABAC)

Instead of only looking at a role, look at **attributes**: of the user (department, location), the resource (owner, sensitivity), the action, or even the context (time of day, device). It's more flexible, and more complex.

```js
// "Doctors can read records of patients in their own department,
//  during their shift."
function canReadRecord(user, record, now) {
  return (
    user.job === "doctor" &&
    user.department === record.department &&
    now >= user.shiftStart && now <= user.shiftEnd
  );
}
```

### Rule-based access control

Confusingly, this is *also* sometimes shortened to "RBAC." Here, access is decided by **rules that apply to everyone**, regardless of role. Things like "no logins from outside these IP ranges" or "the admin panel is closed between 1 and 5 AM for maintenance."

```js
const rules = [
  (req) => allowedIpRanges.includes(ipRange(req.ip)),
  (req) => !isMaintenanceWindow(new Date()),
];

const allowed = rules.every((rule) => rule(req));
```

In real systems you often mix these: roles for the broad strokes, attributes and rules for the tricky edges.

## Seeing both in one request

Here's the flow that finally made the difference clear for me. Every protected request passes through two checkpoints:

```diagram
Request ──▶ [ Authn: who is this? ] ──fail──▶ 401 Unauthorized
                     │ ok
                     ▼
            [ Authz: may they do this? ] ──fail──▶ 403 Forbidden
                     │ ok
                     ▼
                  ✅ Handle request
```

And as Express middleware:

```js
function authenticate(req, res, next) {
  const user = verifyJwt(req.headers.authorization);
  if (!user) return res.status(401).json({ error: "Who are you?" });
  req.user = user;
  next();
}

function authorize(action) {
  return (req, res, next) => {
    if (!can(req.user, action)) {
      return res.status(403).json({ error: "You can't do that." });
    }
    next();
  };
}

app.delete("/posts/:id", authenticate, authorize("post:delete"), deletePost);
```

### 401 vs. 403 (the bit that confused me most)

- **401 Unauthorized** really means **unauthenticated**: "I don't know who you are. Log in or send a valid token."
- **403 Forbidden** means **unauthorized**: "I know exactly who you are, and the answer is still no."

Yes, the name "401 Unauthorized" is a bit misleading. It's a historical quirk of HTTP. Just remember: **401 = authn problem, 403 = authz problem.**

## Part 3: OAuth and single sign-on (SSO)

The last piece is how authn and authz travel *between* services.

**OAuth** is a standard that lets one service pass along permission to another. A typical example: an app asks "Can I read your Google Calendar?" You sign in with Google, approve the request, and the app receives an **access token** limited to just what you agreed to. The app never sees your Google password.

The service that knows who you are and issues those tokens is called an **identity provider (IdP)**. Google, Microsoft Entra ID, Okta, and Auth0 are common ones.

```text
1. You click "Sign in with Google" in App X
2. App X redirects you to Google (the IdP)
3. You log in at Google and approve "read calendar"
4. Google sends App X a code, which it swaps for an access token
5. App X calls the Calendar API with that token
```

One honest footnote I learned along the way: OAuth on its own is about **authorization** (granting access). When you want "log in with..." to also tell the app *who* you are, that's usually **OpenID Connect (OIDC)**, a thin identity layer on top of OAuth 2.0.

**Single sign-on (SSO)** is what this makes possible: log in once with your IdP, and get into all your work apps without a separate password for each. Without it, every app would need its own accounts and its own permission setup, which gets messy fast.

## Quick comparison table

| | Authentication (authn) | Authorization (authz) |
|---|---|---|
| Question it answers | Who are you? | What can you do? |
| Happens | First | After authn |
| Based on | Credentials: passwords, codes, keys, biometrics | Permissions: roles, attributes, rules |
| Who controls it | The user proves it | The system/admin decides it |
| Failure in HTTP | `401 Unauthorized` | `403 Forbidden` |
| Common tools | Passwords, MFA, TLS/mTLS, biometrics, OIDC | RBAC, ABAC, rule-based, OAuth scopes |
| Hotel analogy | Showing your passport at the desk | Which doors your key card opens |

## Key takeaways

- **Authn = identity. Authz = permissions.** Different questions, usually answered in that order.
- **Passwords alone are weak.** Turn on MFA wherever you can, and offer it in what you build.
- **Public key auth (TLS, mTLS)** proves identity without sharing a secret, and it's how machines authenticate each other.
- **RBAC** is a great starting point; reach for **ABAC** or **rules** when roles alone get awkward.
- **401 means "log in." 403 means "logged in, but no."**
- **OAuth** passes permission between services, **OIDC** adds identity, and together they power **SSO**.

I'm still learning, especially around token storage, refresh tokens, and policy engines like OPA. If I got something wrong or you have a better analogy, I'd genuinely love to hear it.

## Reference and further reading

- Cloudflare Learning Center, ["Authn vs. authz: How are they different?"](https://www.cloudflare.com/learning/access-management/authn-vs-authz/), which I used as a starting point for this post.
