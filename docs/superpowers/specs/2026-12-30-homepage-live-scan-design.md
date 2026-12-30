# CyberSentinel homepage: a scan recruiters can try

Status: approved by Arpan on 30 December 2026. Nothing here is built yet.

## Intent

Recruiters open this site from Arpan's portfolio. Within a minute they should have
run a real check, seen why it scored what it did, and know what Arpan built.

Today they see a fixed sample, and everything real needs an account. The live
database is also gone, so sign-in, FAQs, pricing and scans fail.

## Goals

- A visitor can check a link on the homepage at once, without an account or server.
- Every score lists the rules that produced it.
- The page says what Arpan owned and links to the code and tests.
- It no longer looks like a template, and keeps one strong 3D moment.

## Non-goals

- Redesigning the dashboard or sign-in pages. They keep their colours and layout.
- Running message, file, screenshot or phone checks in the browser.
- Restoring the database. That is a separate job (see the end).

## Must not happen

- The page says or implies that a link is safe.
- A well-known real site is called dangerous.
- The browser and the server give different answers for the same link.
- Any number, user count or certification that the code cannot back up.

## Approaches

| Option | Trade-off |
|---|---|
| **A. Scan in the browser (picked by Arpan)** | Instant and independent of the server. The rules exist twice, so shared tests must keep them equal. |
| B. Scan through the live API | Shows the real backend, but the first request took 92 seconds and then failed. |
| C. Written case study | Cannot break, but gives nothing to try. |

## The page

```
[shield] CyberSentinel      Scanners  About  Trust  Resources   Log in  Sign up

Check it before             +------------------------------------------+
you click it                | [ paste a link                 ] [Check] |
                            | paypal.com . account-check.example       |
Paste a link. See the       | └ subdomain  └ the real domain           |
score and the reasons.      | 90  Critical                             |
                            | +60 Uses PayPal's name on another domain |
View the source code        | +20 HTTP, not HTTPS                      |
                            | +10 "login" in the path                  |
      (3D sphere behind)    | Checked in your browser. Nothing sent.   |
                            +------------------------------------------+
Try: Look-alike spelling · Hidden real domain · Ordinary site

How it is built     browser rules / Django API / classifier / PostgreSQL
What Arpan built    backend, database, API integration + links to files
How it is tested    the shared link cases, the API tests, link to each run
All the scanners    compact list, each with its limit
```

1. **Hero.** The scan panel is the main action. It opens with the first example
   already checked by the real code, not a drawing. "Create an account" leaves the
   hero. The headline stays.
2. **How it is built.** A small diagram of the real parts, each linked to its file.
3. **What Arpan built.** The backend, database and API integration of a
   three-person project. The panel's results link to `backend/api/url_analyzer.py`.
4. **How it is tested.** Links to the tests and their latest public run.
5. **All the scanners.** The six cards become a compact list with each limit.
6. The three-step section and the closing account banner are removed. The sections
   above cover them.

The current sample labels `.example` as "the real domain". That is wrong: it is the
ending, and the real domain is `example-bank.example`. The new panel fixes this.

## The scan panel

- Submitting runs at once. Typing does not trigger a check.
- Results show the link split into labelled parts, the score, the level, each rule
  with its points, and what to do next.
- If the points pass 100, the score reads 100 and the list still shows every rule.
- Score 0 reads "No warning signs found" with "This reads the address only. It does
  not open the page."
- Text that is not a link gets the same message the server gives.
- The link is never opened, stored, sent or made clickable.
- Works by keyboard, and results are announced to screen readers.
- On phones the panel comes straight after the headline. Long links scroll sideways
  inside their own box.

## The link rules

These were run on the current code. The browser version must not copy the faults, so
both versions change together.

| Link | Today | After |
|---|---|---|
| `https://www.google.co.in` | 60 High, "brand spoofing" | 0 |
| `https://amazon.jobs/en` | 60 High | 0 |
| `https://purchase.com` | 60 High, contains "chase" | 0 |
| `https://pineapple.com` | 60 High, contains "apple" | 0 |
| `linkedin.com/in/someone` | 20 Medium, "uses HTTP" | 0 |
| `https://evil.blogspot.com/login` | 0, "official and trusted" | 10 |
| `https://user:x@evil.com` | 0, reads the site as `user` | 40, site is `evil.com` |
| `https://xn--pypal-4ve.com` | 0 | 30 |
| `http://paypal.com.account-check.example/login` | 90 Critical | 90 Critical |

Changes:

- Read the host properly, ignoring anything before `@`. Text before `@` adds 40.
- `apple` and `chase` must match a whole word between dots or hyphens. Longer brand
  names still match anywhere in the host.
- Add the brands' real country and careers domains. Remove `blogspot.com`.
- Do not score HTTP when the visitor typed no `http://` or `https://`.
- Encoded international names (`xn--`) add 30, as possible look-alike letters.
- Each rule returns its points, so the page can show the sum.
- Official domains read "This is PayPal's own domain. The page itself was not
  checked", replacing "Connection is safe".
- The signed-in URL page loses its fallback text claiming checks of domain age, SSL
  and threat databases, and the "isolated sandbox" title. Neither check exists.

**Keeping both versions equal.** One file, `shared/url-cases.json`, lists links with
the expected score, level and rules. The Django tests and Node's built-in test runner
both read it, so no new package is needed. A GitHub Actions workflow runs both on
every push. The browser copy lives in `frontend/src/utils/urlAnalyzer.js`.

"The real domain" is the last two parts of the host, or three for common endings
such as `co.in` and `co.uk`. It is a label only and never changes the score.

## Look

An evidence desk: ink, paper and a highlighter.

| Role | Light | Dark |
|---|---|---|
| Page | `#FAFAF8` | `#101113` |
| Panel | `#FFFFFF` | `#17181B` |
| Text | `#17181A` | `#F1F1EE` |
| Secondary text | `#55585E` | `#B4B6BA` |
| Muted text | `#6B6E75` | `#8E9197` |
| Accent, always with dark text | `#FFD84D` | `#FFD84D` |
| Danger | `#C62828` | `#FF7A70` |
| Warning | `#B45309` | `#F2A65A` |

- Yellow marks the main button and the part of the link that matters. It is never
  text on a light page. Red and orange only ever mean risk.
- These apply to public pages only, so the dashboard is unaffected.
- Inter stays, at weights 400, 500 and 600. JetBrains Mono is for links and scores.
  Small spaced capitals go.
- The shield keeps its shape in one flat colour.
- The brackets that label parts of a link are the signature, used only for results.

**3D and motion.** The sphere stays behind the panel, in the new colours. A check
sends one sweep through it, then its points turn grey, orange or red to match the
result. The panel still turns in once on load. The drifting blurs, card tilt and
other loops go. Reduced motion shows a still frame, and the result never waits for
an animation.

## Done when

- Every shared case passes in Python and JavaScript, plus the existing API tests.
- With the API unreachable, the homepage still checks links with no errors.
- No request is made when a link is checked.
- Checked at 375 and 1440 pixels, light and dark, by keyboard and with reduced motion.
- Text contrast is at least 4.5 to 1.

## Left to the builder

Component split, exact spacing, sphere timing, the full list of official brand
domains, and the wording of each rule within the limits above.

## Calls made while reviewing this

- The first example uses the reserved `.example` ending, so no real site is accused.
- Google has a domain for most countries, so its full official list goes in. Other
  brands get the domains they publish. An unlisted one would still be flagged, which
  is why the panel says "not a listed PayPal domain" rather than "fake".
- Other public pages get the new colours and type, but no layout changes.
- The third, amber-accented theme keeps its own colours.
- "Log in" and "Sign up" stay in the header. They fail until the database is back.
- This builds on the uncommitted work in `fix/honest-claims-and-3d`.

## Separate job: the database

Render deleted the free database, and a new free one would also expire after 30
days. Neon's free plan has no expiry and does not pause idle projects. Supabase's
pauses after a week without use. Recommendation: Neon. Arpan creates the account and
sets `DATABASE_URL` in Render; `render.yaml` must stop creating a Render database.
The homepage does not depend on this, but sign-in does.
