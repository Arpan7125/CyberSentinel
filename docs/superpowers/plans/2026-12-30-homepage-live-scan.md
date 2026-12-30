# Homepage Live Scan Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Let a recruiter check a link on the CyberSentinel homepage at once, with no account or server, and see what Arpan built.

**Architecture:** The link rules are fixed in Python and written again in JavaScript. Both read the same rule data and must pass the same case file. The homepage runs the JavaScript version and passes each result to the 3D sphere.

**Tech Stack:** Django 5 / DRF, React 19, Vite 8, plain canvas, Node's built-in test runner, GitHub Actions.

**Spec:** `docs/superpowers/specs/2026-12-30-homepage-live-scan-design.md`

## Global Constraints

- Work on branch `fix/honest-claims-and-3d`. Commit only after Arpan has approved commits there. Never push without being asked.
- End each commit message with `Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>`.
- Add no packages to `frontend/package.json` or `backend/requirements.txt`.
- No page may say or imply that a link is safe.
- Checking a link on the homepage makes no network request, and never opens, stores or links to it.
- Levels: below 20 Low, below 50 Medium, below 80 High, otherwise Critical. Scores stop at 100.
- New colours apply to public pages only. Dashboard and sign-in pages look the same as before.
- Yellow `#FFD84D` always carries dark text and is never text on a light page. Red and orange only mean risk.
- Text contrast is at least 4.5 to 1. Font weights are 400, 500 and 600.
- Under reduced motion the sphere is a still frame. Results never wait for an animation.

## Review Focus

- `http://evil.example\@paypal.com/login`: browsers read `\` as `/`, so the site is `evil.example`. Pinned in Task 1.
- Capitals, spaces around the link, a port or a final dot: same result as the plain link. Pinned in Task 1.
- A visitor edits the box after a result: the old result still names the link it checked. Pinned in Task 6.
- A 2,000-character link on a phone: it scrolls inside its box and the page does not widen. Pinned in Task 6.
- `http://[::1]/` and other odd hosts: a message, never a crash or a score. Pinned in Task 1.

## Files

| File | Job |
|---|---|
| `backend/api/data/url_rules.json` | Brands, endings and keywords, used by Python |
| `frontend/src/data/urlRules.json` | The same file, byte for byte, used by JavaScript |
| `shared/url-cases.json` | Links with expected results, read by both test suites |
| `backend/api/url_analyzer.py` | Python rules |
| `frontend/src/utils/urlAnalyzer.js` | JavaScript rules |
| `frontend/src/components/ui/LinkChecker.jsx` | The scan panel, replacing `HeroConsole.jsx` |
| `frontend/src/components/ui/ScanSphere.jsx` | The sphere, now reacting to results |
| `frontend/src/pages/HomePage.jsx` | The page |
| `.github/workflows/ci.yml` | Runs both test suites on every push |

The rule data is copied because Render builds only `backend/` and Vercel builds only `frontend/`. A test fails if the copies differ.

---

### Task 1: Fix the Python rules

**Files:**
- Create: `shared/url-cases.json`, `backend/api/data/url_rules.json`
- Modify: `backend/api/url_analyzer.py`
- Test: `backend/api/tests.py` (beside `UrlAnalyzerTestCase`)

**Interfaces:**
- Produces: `analyze_url(url_string: str) -> dict` with its current keys. Each item in `threat_indicators` gains `points: int`.
- Produces: `validate_url_shape(url_string: str) -> str | None`, same signature. It also takes over the 2,048-character check that `UrlAnalysisView` does today (`views.py:123`).
- Produces: `url_rules.json` = `{"brands": [{"key", "name", "match": "word"|"anywhere", "domains": []}], "lookalikes": [{"text", "name"}], "riskyEndings": [], "pathKeywords": [], "twoPartEndings": []}`.

- [ ] **Step 1: Write `shared/url-cases.json`**

`rules` lists indicator types in the order they are returned.

```json
{
  "scored": [
    {"url": "https://www.google.co.in", "score": 0, "level": "Low", "rules": []},
    {"url": "https://amazon.jobs/en", "score": 0, "level": "Low", "rules": []},
    {"url": "https://purchase.com", "score": 0, "level": "Low", "rules": []},
    {"url": "https://pineapple.com", "score": 0, "level": "Low", "rules": []},
    {"url": "linkedin.com/in/someone", "score": 0, "level": "Low", "rules": []},
    {"url": "https://www.paypal.com/signin", "score": 0, "level": "Low", "rules": []},
    {"url": "www.paypal.com:443", "score": 0, "level": "Low", "rules": []},
    {"url": "  HTTPS://WWW.GOOGLE.COM./  ", "score": 0, "level": "Low", "rules": []},
    {"url": "https://evil.blogspot.com/login", "score": 10, "level": "Low", "rules": ["Suspicious Keywords in Path"]},
    {"url": "https://user:x@evil.com", "score": 40, "level": "Medium", "rules": ["Text Before @"]},
    {"url": "https://safe@paypal.com", "score": 40, "level": "Medium", "rules": ["Text Before @"]},
    {"url": "https://xn--pypal-4ve.com", "score": 30, "level": "Medium", "rules": ["Encoded International Name"]},
    {"url": "https://münchen.example/", "score": 30, "level": "Medium", "rules": ["Encoded International Name"]},
    {"url": "http://evil.example\\@paypal.com/login", "score": 30, "level": "Medium", "rules": ["Unencrypted Protocol", "Suspicious Keywords in Path"]},
    {"url": "https://secure.apple.com.verify-id.example/", "score": 75, "level": "High", "rules": ["Excessive Subdomains", "Brand Spoofing"]},
    {"url": "http://192.168.1.10/login", "score": 80, "level": "Critical", "rules": ["IP Address Host", "Unencrypted Protocol", "Suspicious Keywords in Path"]},
    {"url": "http://paypal.com.account-check.example/login", "score": 90, "level": "Critical", "rules": ["Unencrypted Protocol", "Brand Spoofing", "Suspicious Keywords in Path"]},
    {"url": "http://paypa1-verify.xyz/signin", "score": 100, "level": "Critical", "rules": ["Unencrypted Protocol", "Suspicious Top Level Domain (TLD)", "Typosquatting Detection", "Suspicious Keywords in Path"]}
  ],
  "rejected": [
    {"url": "", "error": "Enter the link you want checked."},
    {"url": "hello world", "error": "That doesn't look like a link — web addresses don't contain spaces."},
    {"url": "notadomain", "error": "That doesn't look like a full web address. Include the domain ending, e.g. example.com."},
    {"url": "http://[::1]/", "error": "That doesn't look like a full web address. Include the domain ending, e.g. example.com."},
    {"url": "javascript:alert(1)", "error": "Only http and https links can be checked, not 'javascript:'."}
  ]
}
```

- [ ] **Step 2: Write the failing tests** in a new `SharedUrlCaseTests(TestCase)`

```python
def test_shared_scored_cases(self):
    for case in CASES["scored"]:
        with self.subTest(case["url"]):
            result = analyze_url(case["url"])
            self.assertEqual(result["risk_score"], case["score"])
            self.assertEqual(result["risk_level"], case["level"])
            self.assertEqual([i["type"] for i in result["threat_indicators"]], case["rules"])
            self.assertEqual(min(100, sum(i["points"] for i in result["threat_indicators"])), case["score"])

def test_shared_rejected_cases(self):
    for case in CASES["rejected"]:
        with self.subTest(case["url"]):
            self.assertEqual(validate_url_shape(case["url"]), case["error"])

def test_length_limit(self):
    self.assertEqual(validate_url_shape("https://example.com/" + "a" * 2048), "That link is too long to check.")

def test_rule_data_matches_the_browser_copy(self):
    self.assertEqual(API_RULES.read_bytes(), BROWSER_RULES.read_bytes())

def test_official_domain_wording_makes_no_safety_claim(self):
    text = " ".join(analyze_url("https://www.paypal.com")["recommendations"])
    self.assertIn("This is PayPal's own domain. The page itself was not checked", text)
    self.assertNotIn("safe", text.lower())
```

- [ ] **Step 3: Run them:** `python manage.py test api.tests.SharedUrlCaseTests` from `backend/`, with `SECRET_KEY=test-only DEBUG=True`. Expected: FAIL.

- [ ] **Step 4: Write `url_rules.json`** and copy it to `frontend/src/data/urlRules.json`

Move the current constants in, with these changes:
- `name` is the display name: PayPal, Netflix, Apple, Amazon, Microsoft, Google, Chase, Bank of America, Wells Fargo, Facebook.
- `apple` and `chase` use `"match": "word"`. All others use `"anywhere"`.
- Google: every domain at `https://www.google.com/supported_domains`, without the leading dot, plus `gmail.com` and `youtube.com`. Remove `blogspot.com`.
- Amazon: add `amazon.jobs` and its country shops, checked against Amazon's own country list.
- `twoPartEndings`: `co.in`, `co.uk`, `co.jp`, `co.nz`, `co.za`, `co.kr`, `com.au`, `com.br`, `com.sg`, `com.mx`, `ac.in`, `gov.in`, `org.uk`, `ac.uk`, `gov.uk`.

- [ ] **Step 5: Change `url_analyzer.py`**

Check rules in this order: IP host 50, HTTP 20, risky ending 25, more than four host parts 15, text before `@` 40, encoded name 30, brand 60, look-alike 70, each path keyword 10, over 75 characters 10.

- Trim the link, turn every `\` into `/`, and lower-case the scheme. Then take the host from `urlparse(...).hostname` without a final dot.
- Score HTTP only if the visitor typed `http://`. Set `details["protocol"]` to `"not given"` if they typed no scheme.
- "Text Before @" looks only at the part before the first `/`, `?` or `#`.
- An encoded name is a host part starting `xn--`, or any non-ASCII letter in the host. Its text says the letters may be look-alikes. Severity is Medium, and High for text before `@`.
- A `"word"` brand must equal a whole piece after splitting the host on `.` and `-`.
- Brand text: `Uses the name 'PayPal', but this is not a listed PayPal domain.`
- An official domain clears the other rules, unless there is text before `@`.

- [ ] **Step 6: Run all API tests:** `python manage.py test api`. Expected: OK. The two existing tests in `UrlAnalyzerTestCase` pass unchanged.

- [ ] **Step 7: Commit:** `fix: correct the link rules and share their test cases`

---

### Task 2: The same rules in the browser

**Files:**
- Create: `frontend/src/utils/urlAnalyzer.js`, `frontend/src/utils/urlAnalyzer.test.js`
- Modify: `frontend/src/utils/validation.js:40-95`, `frontend/package.json` (`"test": "node --test \"src/**/*.test.js\""`)

**Interfaces:**
- Consumes: `urlRules.json` and `url-cases.json` from Task 1.
- Produces: `analyzeUrl(link: string) -> result`, the same shape and key names as Python.
- Produces: `splitHost(host: string) -> { subdomain: string, registrable: string }`. For an IP address, `subdomain` is `''`.
- Produces: `validateUrl(value: string) -> string | null`, unchanged signature.

- [ ] **Step 1: Write the failing tests**

```js
for (const c of cases.scored) test(`scores ${c.url}`, () => {
  const r = analyzeUrl(c.url);
  assert.deepEqual([r.risk_score, r.risk_level, r.threat_indicators.map((i) => i.type)], [c.score, c.level, c.rules]);
});
for (const c of cases.rejected) test(`rejects "${c.url}"`, () => assert.equal(validateUrl(c.url), c.error));

test('finds the real domain', () => {
  assert.deepEqual(splitHost('paypal.com.account-check.example'), { subdomain: 'paypal.com', registrable: 'account-check.example' });
  assert.deepEqual(splitHost('www.sbi.co.in'), { subdomain: 'www', registrable: 'sbi.co.in' });
  assert.deepEqual(splitHost('192.168.1.10'), { subdomain: '', registrable: '192.168.1.10' });
});
```

- [ ] **Step 2: Run `npm test`** from `frontend/`. Expected: FAIL, module not found.

- [ ] **Step 3: Write `urlAnalyzer.js`.** Import the JSON with `with { type: 'json' }` and local files with their `.js` ending, so both Node and Vite load it. Split the link by hand and not with `new URL`, which rewrites hosts in ways Python does not. Copy the rule text from Python word for word.

- [ ] **Step 4: Fix `validateUrl`** so `http://[::1]/` returns the shared message.

- [ ] **Step 5: Run `npm test`, `npm run lint` and `npm run build`.** Expected: all pass.

- [ ] **Step 6: Commit:** `feat: run the link rules in the browser`

---

### Task 3: Run both test suites on every push

**Files:**
- Create: `.github/workflows/ci.yml`

- [ ] **Step 1: Write the workflow**, for pushes and pull requests, with read-only `contents` permission and two jobs:
  - `api`: Python 3.11, `pip install -r requirements.txt`, `python manage.py test api`, in `backend/`, with `SECRET_KEY=ci-only` and `DEBUG=True`.
  - `site`: Node 24, `npm ci`, `npm run lint`, `npm test`, `npm run build`, in `frontend/`.
- [ ] **Step 2: Run each command locally** in that order. Expected: all succeed. The workflow itself can only be proven after a push.
- [ ] **Step 3: Commit:** `ci: test the API and the site on every push`

---

### Task 4: Remove the remaining false claims in signed-in pages

**Files:**
- Modify: `frontend/src/pages/customer/UrlScannerPage.jsx:32-37,134,226,261`, `frontend/src/pages/customer/PhoneScamPage.jsx:209`, `frontend/src/components/GuidelinesPage.jsx:45`, `frontend/src/pages/customer/FileScannerPage.jsx:215-216`, `frontend/src/pages/TermsPage.jsx:26`

- [ ] **Step 1: URL scanner.** Delete the fallback claiming checks of "domain age, SSL status, and threat databases". Rename "ISOLATED SANDBOX PREVIEW" to "Link details". Change the green "SECURE" badge to "HTTPS", and "UNSECURE" to "HTTP", or "Not given" for `"not given"`. Show each rule's `points`.
- [ ] **Step 2: Score tooltip.** Replace its text with: `Each rule that matches adds points, up to 100. The rules read the address only. They do not open the page. 80 and above is Critical.`
- [ ] **Step 3: Other pages.** Remove the "1.2 million" network claim and the domain age claim. Read what the file and phone endpoints in `backend/api/views.py` return, and describe only that. Remove any row or sentence about sandbox execution that no code backs.
- [ ] **Step 4: Search again:** `grep -rniE "domain age|blacklist|sandbox preview|telemetry network|sandbox execution|threat databases" frontend/src`. Expected: no matches.
- [ ] **Step 5: Run lint and build.** Expected: both pass.
- [ ] **Step 6: Commit:** `fix: describe only the checks that run`

---

### Task 5: The evidence-desk look, public pages only

**Files:**
- Modify: `frontend/src/index.css`, `frontend/src/layouts/PublicLayout.jsx`, `frontend/src/components/navigation/PublicNavbar.jsx`, `frontend/src/components/navigation/Footer.jsx`

**Interfaces:**
- Produces: `<body data-surface="public">` while a public page is open.
- Produces: `--accent-text` (accent used as text) and `--on-accent` (text on the accent).

- [ ] **Step 1: Mark public pages.** `PublicLayout` sets `document.body.dataset.surface = 'public'` in a layout effect and removes it on unmount. Use this attribute, not a class: three files reset `body.className` when the theme changes.
- [ ] **Step 2: Add the two tokens** on `body`, defaulting to `var(--accent)` and `#fff`, so other pages do not change. In public-page and chatbot rules, replace `color: var(--accent)` with `var(--accent-text)`, and white text on the accent with `var(--on-accent)`. Do the same for inline styles in `DocumentationPage`, `SolutionsPage` and `HomePage`.
- [ ] **Step 3: Set the colours** under `body.theme-light[data-surface="public"]` and `body.theme-dark[data-surface="public"]`:

| Token | Light | Dark |
|---|---|---|
| `--bg-primary` | `#FAFAF8` | `#101113` |
| `--bg-secondary`, `--bg-card`, `--bg-card-solid` | `#FFFFFF` | `#17181B` |
| `--text-primary` | `#17181A` | `#F1F1EE` |
| `--text-secondary` | `#55585E` | `#B4B6BA` |
| `--text-muted` | `#6B6E75` | `#8E9197` |
| `--accent` | `#FFD84D` | `#FFD84D` |
| `--on-accent` | `#17181A` | `#17181A` |
| `--accent-text` | `#17181A` | `#FFD84D` |
| `--sev-critical` | `#C62828` | `#FF7A70` |
| `--sev-high`, `--sev-medium` | `#B45309` | `#F2A65A` |

Set `--accent-glow` to transparent, and tint `--accent-soft`, `--accent-muted`, `--accent-hover` and the borders to match. Leave `theme-amber` alone.

- [ ] **Step 4: Type and logo.** Under the public attribute, cap weights at 600 and make `.section-label` and `.hc-kicker` sentence case with normal spacing. In the navbar and footer, show the shield in one flat colour with a CSS mask of `/logo.svg` filled with `--text-primary`. Do not edit `logo.svg`, which the dashboard uses.
- [ ] **Step 5: Check in the browser:** every public page in light and dark, then `/login`. Expected: no purple on public pages, readable text everywhere, and `/login` unchanged from before.
- [ ] **Step 6: Commit:** `style: give public pages the evidence-desk look`

---

### Task 6: The live scan panel and reacting sphere

**Files:**
- Create: `frontend/src/components/ui/LinkChecker.jsx`
- Modify: `frontend/src/components/ui/ScanSphere.jsx`, `frontend/src/pages/HomePage.jsx` (hero only), `frontend/src/index.css` (`.hc-*`, `.scan-sphere`)
- Delete: `frontend/src/components/ui/HeroConsole.jsx`

**Interfaces:**
- Consumes: `analyzeUrl`, `splitHost`, `validateUrl` (Task 2) and the tokens from Task 5.
- Produces: `EXAMPLES: { label, url }[]`, exported from `frontend/src/data/linkExamples.js`.
- Produces: `<LinkChecker onChecked={(level: string) => void} />`.
- Produces: `<ScanSphere level={string} checks={number} />`. A change in `checks` starts one sweep.

- [ ] **Step 1: Write `linkExamples.js`:** "Hidden real domain" `http://paypal.com.account-check.example/login`, "Look-alike spelling" `http://paypa1-verify.example/signin`, "Ordinary site" `https://www.wikipedia.org/`.
- [ ] **Step 2: Build `LinkChecker`.**
  - A labelled text input and a "Check" button in a form. It opens with the first example already checked by `analyzeUrl`.
  - The result names the link it checked, split into "subdomain" and "the real domain" with the bracket labels, and highlights the real domain in yellow with dark text. Links and scores use JetBrains Mono. Then come the score, the level, each rule with `+points`, and the first recommendation.
  - Score 0 reads `No warning signs found` and `This reads the address only. It does not open the page.`
  - A link the rules reject shows the `validateUrl` message through `aria-describedby`, and clears the old result.
  - The result area is `aria-live="polite"`. It does not announce the opening example.
  - The footer reads `Checked in your browser. Nothing was sent.` and links to `url_analyzer.py` on GitHub.
  - Example buttons fill the box and check at once.
- [ ] **Step 3: Change `ScanSphere`.** Remove the looping sweep. On each new `checks` value, run one 1.4-second sweep. Points it has passed take the level's colour: grey for Low, orange for Medium and High, red for Critical. Slow rotation stays. Read colours again when `data-surface` changes as well as `class`. Pass props through refs, so a check does not rebuild the canvas.
- [ ] **Step 4: Rebuild the hero.** Keep the headline. The text under it is `Paste a link. See the score and the reasons.` Replace the two buttons with one "View the source code" link. Remove both `ambient-blob`s, the grid, `hc-beam` and the tilt that follows the pointer. The panel still turns in once on load. On phones, the panel follows the headline.
- [ ] **Step 5: Test in the browser** with `cybersentinel-dev` and no API running:

| Do | Expect |
|---|---|
| Load the page | First example shows 90, Critical, three rules adding to 90 |
| Check `https://www.google.co.in` | 0, "No warning signs found" |
| Check `hello world` | The spaces message, no score, no old result |
| Edit the box after a result | The result still names the link it checked |
| Check a 2,000-character link at 375 px | Page width stays 375 |
| Check `https://x.example/<img src=x onerror=alert(1)>` | Rejected for the space, with no image or alert |
| Watch the network log during a check | No requests |
| Use Tab and Enter only | Every control works with a visible focus ring |
| Turn on reduced motion | Result appears, sphere is still |

- [ ] **Step 6: Run `npm test`, lint and build.** Expected: all pass.
- [ ] **Step 7: Commit:** `feat: check links live on the homepage`

---

### Task 7: The proof-of-work sections

**Files:**
- Modify: `frontend/src/pages/HomePage.jsx`, `frontend/src/index.css`, `README.md`

- [ ] **Step 1: Replace everything below the hero** with four sections. Links go to `https://github.com/Arpan7125/CyberSentinel/blob/master/`.
  - **How it is built:** a diagram in HTML and CSS of browser rules, Django API, scikit-learn classifier and PostgreSQL. Each part links to `urlAnalyzer.js`, `views.py`, `ml_classifier.py` or `models.py`. It stacks on phones.
  - **What Arpan built:** `CyberSentinel is a three-person MCA project. Arpan Mukherjee built the backend, the database and the API integration.` Link to three real files, one for each.
  - **How it is tested:** say that the browser and server rules must pass the same cases. Link to `shared/url-cases.json`, `tests.py` and `https://github.com/Arpan7125/CyberSentinel/actions`. State no test count.
  - **All the scanners:** a two-column list from `SCANNERS`, showing `title`, `summary` and `limit`.
- [ ] **Step 2: Remove** the three-step section, the closing banner, and any CSS that only they used.
- [ ] **Step 3: Update `README.md`:** the homepage check, `npm test`, and how to change a rule: edit both JSON copies and add a shared case.
- [ ] **Step 4: Check in the browser** at 375 and 1440 px, light and dark. Expected: no sideways scrolling and no console errors. Confirm each linked file exists with `git ls-files`.
- [ ] **Step 5: Commit:** `feat: show how CyberSentinel is built and tested`

---

### Task 8: Final check

- [ ] **Step 1:** Run the API tests, `npm test`, lint and build. Expected: all pass.
- [ ] **Step 2:** Serve the production build with no API. Repeat the Task 6 table. Expected: the same results.
- [ ] **Step 3:** Measure text contrast on the homepage in both themes. Expected: at least 4.5 to 1.
- [ ] **Step 4:** Go through "Done when" in the design and list anything unmet.
- [ ] **Step 5:** Report to Arpan, and ask before merging. Merging to `master` deploys both sites. Afterwards, check that the live homepage works, retake the portfolio's CyberSentinel screenshot, and check that the Actions run passed.

## Not in this plan

The database. Sign-in stays broken until Arpan creates one (Neon is recommended) and sets `DATABASE_URL` in Render. The homepage works without it.
