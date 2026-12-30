"""Score a link from its text alone. Nothing here opens the page.

The homepage runs the same rules in the browser, from
`frontend/src/utils/urlAnalyzer.js`. Both must pass `shared/url-cases.json`, so
change the two together. The brand and keyword lists live in
`data/url_rules.json`, which has an identical copy in the frontend.
"""
import json
import re
from pathlib import Path

RULES = json.loads((Path(__file__).parent / "data" / "url_rules.json").read_text(encoding="utf-8"))

MAX_URL_CHARS = 2048

#: Schemes a link checker has any business being handed. Anything else is
#: either not a web address at all (`javascript:`, `data:`) or something we
#: cannot reason about, and is rejected outright rather than scored.
ALLOWED_SCHEMES = {"http", "https"}

_SCHEME_RE = re.compile(r"^([a-z][a-z0-9+.-]*)://", re.I | re.A)
_BARE_SCHEME_RE = re.compile(r"^([a-z][a-z0-9+.-]*):", re.I | re.A)

#: Hostname label rules: letters, digits, and hyphens, not starting or ending
#: with a hyphen, joined by dots, with a final label of at least two letters
#: (or an encoded international ending such as `xn--p1ai`).
_HOSTNAME_RE = re.compile(
    r"^(?=.{1,253}$)"
    r"(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+"
    r"(?:[a-z]{2,63}|xn--[a-z0-9-]{1,58}[a-z0-9])$"
)

#: Dotted-quad, so an IP-literal host is accepted — those are a genuine phishing
#: signal the analyser scores, not malformed input.
_IPV4_RE = re.compile(r"^(?:[0-9]{1,3}\.){3}[0-9]{1,3}$")


def _split_link(link):
    """Return (scheme, host, has_userinfo, path_and_query), the way browsers read it.

    Split by hand because `urlparse` keeps `\\` in the host and raises on some
    input, and because the browser version has to split links identically.
    """
    link = link.strip().replace("\\", "/")
    match = _SCHEME_RE.match(link)
    scheme = match.group(1).lower() if match else ""
    rest = link[match.end():] if match else link

    authority = re.match(r"[^/?#]*", rest).group()
    tail = rest[len(authority):].split("#", 1)[0].lower()
    _, at, host = authority.rpartition("@")
    # Browsers also accept these full-width dots.
    host = re.sub(r"[\u3002\uff0e\uff61]", ".", host.lower())
    host = re.sub(r":[0-9]*$", "", host)
    if host.endswith("."):
        host = host[:-1]
    return scheme, host, bool(at), tail


def validate_url_shape(url_string):
    """Reject input that is not a web address. Returns an error string or None.

    Returning a reassuring verdict for input that was never a link is worse
    than returning nothing, so this runs before any scoring happens.
    """
    candidate = (url_string or "").strip()
    if not candidate:
        return "Enter the link you want checked."
    if len(candidate) > MAX_URL_CHARS:
        return "That link is too long to check."
    if any(ch.isspace() for ch in candidate):
        return "That doesn't look like a link — web addresses don't contain spaces."

    scheme, host, _, _ = _split_link(candidate)
    if not scheme:
        # "example.com:8080" is a port, "javascript:alert(1)" is a scheme.
        bare = _BARE_SCHEME_RE.match(candidate)
        if bare and "." not in bare.group(1):
            scheme = bare.group(1).lower()
    if scheme and scheme not in ALLOWED_SCHEMES:
        return f"Only http and https links can be checked, not '{scheme}:'."

    if not host:
        return "That doesn't look like a link. Include the site address, e.g. example.com/page."
    if _IPV4_RE.match(host):
        if any(int(part) > 255 for part in host.split(".")):
            return "That IP address isn't valid."
        return None
    if "." not in host:
        return ("That doesn't look like a full web address. Include the domain ending, "
                "e.g. example.com.")

    if not host.isascii():
        # An internationalised domain: convert to its ASCII form before matching.
        try:
            host = host.encode("idna").decode("ascii").lower()
        except UnicodeError:
            return "That doesn't look like a valid web address. Check it for typos."
    if not _HOSTNAME_RE.match(host):
        return "That doesn't look like a valid web address. Check it for typos."
    return None


def _official_brand(host):
    """The brand whose own domain this is, or None."""
    for brand in RULES["brands"]:
        if any(host == d or host.endswith("." + d) for d in brand["domains"]):
            return brand
    return None


def _named_brand(host):
    """The first brand whose name appears in the host, or None."""
    for brand in RULES["brands"]:
        words = [w for w in re.split(r"[.-]", host) if w not in brand.get("ignoreWords", [])]
        if brand["match"] == "word":
            named = brand["key"] in words
        else:
            named = any(brand["key"] in word for word in words)
        if named or any(text in host for text in brand.get("alsoMatch", [])):
            return brand
    return None


def _recommendations(score, level, official):
    if official:
        return [f"This is {official['name']}'s own domain. The page itself was not checked."]
    if level in ("High", "Critical"):
        return [
            "Do NOT click links, enter passwords, or type bank details on this page.",
            "Close the page immediately if it is already open.",
            "Verify the domain address. Authentic brands use specific domain structures.",
            "If you entered credentials, reset your passwords immediately across all services.",
        ]
    if level == "Medium":
        return [
            "Check the spelling of the address carefully before you open it.",
            "Do not enter passwords or card numbers.",
            "If this link came from someone you don't know, don't open it.",
        ]
    return [
        ("Only minor warning signs were found." if score else "No warning signs were found in this URL.")
        + " That is not a guarantee it is safe.",
        "Always check the browser address bar to ensure you are on the correct site.",
        "A padlock only means the connection is encrypted. Phishing sites have one too.",
    ]


def analyze_url(url_string):
    link = url_string.strip()
    scheme, host, has_userinfo, tail = _split_link(link)
    labels = host.split(".")
    is_ip = bool(_IPV4_RE.match(host))
    official = _official_brand(host)
    spoofed = None
    indicators = []

    def flag(kind, severity, points, description):
        indicators.append(
            {"type": kind, "severity": severity, "points": points, "description": description})

    # A brand's own domain clears every rule except text before "@", which is
    # misleading wherever it leads.
    if is_ip:
        flag("IP Address Host", "High", 50,
             "The URL uses a raw IP address instead of a domain name, which is extremely rare for legitimate websites.")
    if scheme == "http" and not official:
        flag("Unencrypted Protocol", "Medium", 20,
             "The site uses HTTP instead of secure HTTPS. Data sent to this site is not encrypted.")
    if labels[-1] in RULES["riskyEndings"] and not official:
        flag("Suspicious Top Level Domain (TLD)", "High", 25,
             f"The domain ends in '.{labels[-1]}', an ending often used for spam and phishing.")
    if len(labels) > 4 and not official:
        flag("Excessive Subdomains", "Medium", 15,
             "The URL uses multiple subdomain layers, a common trick to bury the real domain name in the address bar.")
    if has_userinfo:
        flag("Text Before @", "High", 40,
             "The browser ignores everything before the '@', so that text can pretend to be the site's name.")
    if not official:
        if not host.isascii() or any(label.startswith("xn--") for label in labels):
            flag("Encoded International Name", "Medium", 30,
                 "The name uses international letters, which can look the same as ordinary ones.")
        brand = _named_brand(host)
        if brand:
            spoofed = brand["name"]
            flag("Brand Spoofing", "Critical", 60,
                 f"Uses the name '{spoofed}', but this is not a listed {spoofed} domain.")
        lookalike = next((x for x in RULES["lookalikes"] if x["text"] in host), None)
        if lookalike:
            spoofed = lookalike["name"]
            flag("Typosquatting Detection", "Critical", 70,
                 f"The domain uses look-alike characters (like numbers replacing letters) to mimic '{spoofed}'.")
        keywords = [word for word in RULES["pathKeywords"] if word in tail]
        if keywords:
            flag("Suspicious Keywords in Path", "Medium", 10 * len(keywords),
                 f"The address contains words used on sign-in and payment pages: {', '.join(keywords)}.")
        if len(link) > 75:
            flag("Abnormal URL Length", "Low", 10,
                 f"The URL is exceptionally long ({len(link)} characters), which is often used to conceal the target host.")

    score = min(100, sum(item["points"] for item in indicators))
    level = "Low" if score < 20 else "Medium" if score < 50 else "High" if score < 80 else "Critical"

    return {
        "risk_score": float(score),
        "risk_level": level,
        "threat_indicators": indicators,
        "details": {
            "domain": host,
            "protocol": scheme or "not given",
            "subdomain_count": 0 if is_ip else max(0, len(labels) - 2),
            "has_https": scheme == "https",
            "ip_address_host": is_ip,
            "brand_spoofing": spoofed is not None,
            "spoofed_brand": spoofed,
        },
        "recommendations": _recommendations(score, level, None if has_userinfo else official),
    }
