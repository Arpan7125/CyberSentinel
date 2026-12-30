import logging

from django.conf import settings
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import AllowAny

from .models import ScanLog, QuizQuestion
from .consent import scan_log_user
from .serializers import ScanLogSerializer, QuizQuestionSerializer
from .ml_classifier import classifier
from .url_analyzer import analyze_url, validate_url_shape
from .ocr_processor import extract_text_from_image
from .dashboard_utils import compute_dashboard_stats
from .throttles import SCAN_THROTTLES

logger = logging.getLogger('api')

#: Longest text the classifier will accept. Django's DATA_UPLOAD_MAX_MEMORY_SIZE
#: would allow ten megabytes through, which is a denial-of-service against the
#: ML pipeline rather than a scan anyone meant to run.
MAX_TEXT_CHARS = getattr(settings, 'MAX_SCAN_TEXT_CHARS', 20000)

#: Content types the screenshot scanner will decode. Checking the browser's
#: declared type is not sufficient on its own — the pixel decode below is what
#: actually proves the bytes are an image — but it rejects the obvious cases
#: before any decoding happens.
ALLOWED_IMAGE_TYPES = {'image/png', 'image/jpeg', 'image/webp', 'image/tiff', 'image/bmp'}

#: Hard ceiling for any uploaded artefact.
MAX_UPLOAD_BYTES = getattr(settings, 'MAX_UPLOAD_BYTES', 10 * 1024 * 1024)


def verify_image_bytes(image_file):
    """Prove the upload really decodes as an image, and is not a decompression bomb.

    Returns an error string, or None when the file is usable. Pillow's `verify`
    parses the header without materialising the pixels, so a declared
    50,000 x 50,000 PNG is rejected on its dimensions rather than after
    allocating several gigabytes of bitmap.
    """
    try:
        from PIL import Image
    except ImportError:  # pragma: no cover - Pillow is a hard dependency
        return None

    # Roughly 80 megapixels: comfortably above any real screenshot, far below
    # what it takes to exhaust a worker.
    max_pixels = 80_000_000
    previous_limit = Image.MAX_IMAGE_PIXELS
    Image.MAX_IMAGE_PIXELS = max_pixels

    try:
        image_file.seek(0)
        with Image.open(image_file) as probe:
            fmt = (probe.format or '').upper()
            width, height = probe.size
            probe.verify()
    except Exception:
        return ("That file isn't a readable image. Upload a PNG, JPEG, WebP, TIFF, "
                "or BMP screenshot.")
    finally:
        Image.MAX_IMAGE_PIXELS = previous_limit
        image_file.seek(0)

    if fmt not in {'PNG', 'JPEG', 'WEBP', 'TIFF', 'BMP', 'MPO'}:
        return ("That image format isn't supported. Upload a PNG, JPEG, WebP, TIFF, "
                "or BMP screenshot.")

    if width * height > max_pixels:
        return "That image is too large to process. Crop it and try again."

    return None


class TextAnalysisView(APIView):
    """Public scam-text analysis. Anonymous scans are allowed but tightly
    rate-limited, since each one runs the classifier."""
    permission_classes = [AllowAny]
    throttle_classes = SCAN_THROTTLES

    def post(self, request):
        text = request.data.get("text", "")

        if not isinstance(text, str) or not text.strip():
            return Response({"error": "Enter the message text you want scanned."},
                            status=status.HTTP_400_BAD_REQUEST)

        if len(text) > MAX_TEXT_CHARS:
            return Response(
                {"error": f"That message is too long to scan. Keep it under "
                          f"{MAX_TEXT_CHARS:,} characters."},
                status=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE)
        
        result = classifier.analyze_text(text)
        
        user = scan_log_user(request)
        # Log to database
        ScanLog.objects.create(
            user=user,
            scan_type='TEXT',
            input_content=text[:200] + ('...' if len(text) > 200 else ''),
            risk_score=result["risk_score"],
            risk_level=result["risk_level"]
        )
        
        return Response(result, status=status.HTTP_200_OK)


class UrlAnalysisView(APIView):
    permission_classes = [AllowAny]
    throttle_classes = SCAN_THROTTLES

    def post(self, request):
        url = request.data.get("url", "")

        if not isinstance(url, str) or not url.strip():
            return Response({"error": "Enter the link you want checked."},
                            status=status.HTTP_400_BAD_REQUEST)

        url = url.strip()

        # Refuse input that is not a web address rather than scoring it. The old
        # behaviour ran anything through the analyser, so "hello world" came back
        # with a risk score and a reassuring verdict — worse than no answer.
        shape_error = validate_url_shape(url)
        if shape_error:
            return Response({"error": shape_error}, status=status.HTTP_400_BAD_REQUEST)

        result = analyze_url(url)
        
        user = scan_log_user(request)
        # Log to database
        ScanLog.objects.create(
            user=user,
            scan_type='URL',
            input_content=url,
            risk_score=result["risk_score"],
            risk_level=result["risk_level"]
        )
        
        return Response(result, status=status.HTTP_200_OK)


class ScreenshotAnalysisView(APIView):
    permission_classes = [AllowAny]
    throttle_classes = SCAN_THROTTLES

    def post(self, request):
        image_file = request.FILES.get("image", None)
        if not image_file:
            return Response({"error": "Choose a screenshot to scan."},
                            status=status.HTTP_400_BAD_REQUEST)

        # A filename extension is a claim by the client, not evidence. This view
        # previously trusted `name.endswith(...)` and nothing else, so any file
        # renamed to .png reached the decoder, and nothing capped the size at all
        # — an image bomb was a one-request outage.
        if image_file.size > MAX_UPLOAD_BYTES:
            return Response(
                {"error": f"That image is larger than the "
                          f"{MAX_UPLOAD_BYTES // (1024 * 1024)} MB limit."},
                status=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE)

        declared_type = (getattr(image_file, 'content_type', '') or '').lower().split(';')[0]
        if declared_type and declared_type not in ALLOWED_IMAGE_TYPES:
            return Response({"error": "That file type isn't supported. Upload a PNG, JPEG, "
                                      "WebP, TIFF, or BMP screenshot."},
                            status=status.HTTP_400_BAD_REQUEST)

        format_error = verify_image_bytes(image_file)
        if format_error:
            return Response({"error": format_error}, status=status.HTTP_400_BAD_REQUEST)

        # Temporary save image to read it (Django handles in-memory vs temporary files)
        try:
            extracted_text, engine_used = extract_text_from_image(image_file)

            if not extracted_text:
                # Honest failure — never score/classify an empty extraction as "safe".
                return Response({
                    "error": engine_used,
                    "extracted_text": "",
                    "ocr_engine": engine_used,
                }, status=status.HTTP_422_UNPROCESSABLE_ENTITY)

            # Now run text analysis on the extracted text
            text_result = classifier.analyze_text(extracted_text)
            
            # Also extract URLs from the text to perform URL analysis
            import re
            urls = re.findall(r'https?://[^\s]+', extracted_text)
            url_result = None
            if urls:
                # Analyze the first URL found
                url_result = analyze_url(urls[0])
                # If URL is critical, boost text result score
                if url_result["risk_score"] > text_result["risk_score"]:
                    text_result["risk_score"] = url_result["risk_score"]
                    text_result["risk_level"] = url_result["risk_level"]
                    # Add URL threat indicators
                    text_result["threat_indicators"].extend(url_result["threat_indicators"])
            
            # Ensure threat indicators are unique by type
            seen = set()
            dedup_indicators = []
            for ind in text_result["threat_indicators"]:
                if ind["type"] not in seen:
                    seen.add(ind["type"])
                    dedup_indicators.append(ind)
            text_result["threat_indicators"] = dedup_indicators

            user = scan_log_user(request)
            # Log to database
            ScanLog.objects.create(
                user=user,
                scan_type='SCREENSHOT',
                input_content=f"[Image: {image_file.name}] Extracted Text: {extracted_text[:100]}...",
                risk_score=text_result["risk_score"],
                risk_level=text_result["risk_level"]
            )
            
            response_data = {
                "extracted_text": extracted_text,
                "ocr_engine": engine_used,
                "risk_score": text_result["risk_score"],
                "risk_level": text_result["risk_level"],
                "threat_indicators": text_result["threat_indicators"],
                "highlighted_words": text_result["highlighted_words"],
                "recommendations": text_result["recommendations"],
                "associated_url_analysis": url_result
            }
            return Response(response_data, status=status.HTTP_200_OK)
        except Exception:
            # The exception text can carry library internals and file paths, so
            # it goes to the log and never to the caller.
            logger.exception('Screenshot OCR failed')
            return Response({"error": "We couldn't read text from that image. Try a clearer "
                                      "screenshot, or paste the message text instead."},
                            status=status.HTTP_502_BAD_GATEWAY)


class DashboardStatsView(APIView):
    """Anonymous callers see only the stats for anonymous scans; signed-in users
    see their own. Public so the marketing-site demo can render real numbers."""
    permission_classes = [AllowAny]

    def get(self, request):
        user = request.user if request.user and request.user.is_authenticated else None
        return Response(compute_dashboard_stats(user), status=status.HTTP_200_OK)


class QuizQuestionView(APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        # Prepopulate quiz questions if empty
        if QuizQuestion.objects.count() == 0:
            self._prepopulate_quiz()
            
        questions = QuizQuestion.objects.all()
        serializer = QuizQuestionSerializer(questions, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)

    def _prepopulate_quiz(self):
        questions = [
            {
                "scenario_name": "IRS Tax Refund SMS Alert",
                "sender": "+1 (800) 492-9102",
                "subject": "SMS Text Message",
                "body": "IRS Alert: We detected an unpaid tax refund of $432.10 under your name. Claim your tax credit now by filling this secure form: http://irs-tax-refund-portal.org",
                "is_phishing": True,
                "explanation": "This is a typical tax phishing scam. The IRS never contacts taxpayers via text message to request bank details or offer refunds. Additionally, the domain 'irs-tax-refund-portal.org' is fake; the official IRS domain is irs.gov.",
                "clues": ["irs-tax-refund-portal.org", "refund of $432.10", "Claim your tax credit now"]
            },
            {
                "scenario_name": "Netflix Billing Issue Email",
                "sender": "billing-support@netflix-alerts-billing.com",
                "subject": "Action Required: Update payment card immediately",
                "body": "Dear Netflix Member, your monthly subscription payment failed. We will suspend your service in 24 hours if payment is not updated. Click here to confirm billing profile details: http://netflix-payment-check.net/billing",
                "is_phishing": True,
                "explanation": "This email uses a generic greeting ('Dear Netflix Member') instead of your name, creates artificial urgency (24 hours), and uses a spoofed domain 'netflix-alerts-billing.com' and destination link 'netflix-payment-check.net' instead of official netflix.com.",
                "clues": ["netflix-alerts-billing.com", "suspend your service in 24 hours", "netflix-payment-check.net"]
            },
            {
                "scenario_name": "Company IT Team Software Update",
                "sender": "it-support@corporatesecurity-hub.com",
                "subject": "Mandatory Security Upgrade for Internal Slack Portal",
                "body": "Hi team, we are upgrading our internal Slack client security protocols. Please download the patch executable from our secure engineering file store and run it immediately: http://internal-engineering-shares.info/slack_patch.exe",
                "is_phishing": True,
                "explanation": "This is an internal spear-phishing attack attempting to distribute malware. IT support will rarely ask you to run an arbitrary executable file from an external '.info' domain. Always confirm suspicious software updates with your IT administrators first.",
                "clues": ["slack_patch.exe", "corporatesecurity-hub.com", "internal-engineering-shares.info"]
            },
            {
                "scenario_name": "Amazon Package Delivery Confirm",
                "sender": "auto-confirm@amazon.com",
                "subject": "Your Amazon order #409-918274-12847 has shipped",
                "body": "Hello Joshua, thanks for shopping. Your order was successfully packed and shipped. You can trace its shipment status securely on your official Amazon portal dashboard or mobile app.",
                "is_phishing": False,
                "explanation": "This is a legitimate order notification. The sender domain matches amazon.com, it uses the recipient's actual name, it provides a realistic order tracking number, and it does not link to any suspicious external portals, instructing the user to log in safely via their app.",
                "clues": []
            },
            {
                "scenario_name": "Metamask Wallet Seed Recovery",
                "sender": "Metamask Alerts Team",
                "subject": "Immediate wallet verification required to avoid account block",
                "body": "Dear MetaMask Customer, our smart contract upgrade requires all active wallets to re-verify their status. Failure to input your 12-word seed phrase will lead to wallet suspension. Sync now at: http://metamask-ledger-sec.com",
                "is_phishing": True,
                "explanation": "No legitimate crypto wallet provider (like MetaMask or Ledger) will EVER ask you for your 12-word seed recovery phrase. Your seed phrase should never be typed online. The site 'metamask-ledger-sec.com' is a malicious credential harvester.",
                "clues": ["metamask-ledger-sec.com", "12-word seed phrase", "wallet suspension"]
            },
            {
                "scenario_name": "Colleague Code Review Notification",
                "sender": "notifications@github.com",
                "subject": "[GitHub] Pull Request #14: Added OCR models and classifier logic",
                "body": "Hi Joshua, Arpan requested your review on the pull request. Let's merge these changes to the primary repository once all tests pass.",
                "is_phishing": False,
                "explanation": "This is a normal automated notification from GitHub. It refers to your current project workspace, matches the official sender domain, has no urgent threat language, and points to routine professional collaboration.",
                "clues": []
            }
        ]
        
        for q in questions:
            QuizQuestion.objects.create(
                scenario_name=q["scenario_name"],
                sender=q["sender"],
                subject=q["subject"],
                body=q["body"],
                is_phishing=q["is_phishing"],
                explanation=q["explanation"],
                clues=q["clues"]
            )


import hashlib
import logging
import re

import requests
from django.conf import settings

from .models import ScamReport

logger = logging.getLogger(__name__)

# Uploads are hashed in a streaming fashion, but still bounded so a single
# request cannot exhaust a worker (see MAX_UPLOAD_BYTES at the top of this module).


def _vt_threat_label(vt_data, malicious):
    """Prefer the malware family names the engines actually assigned over the
    file's own (attacker-chosen) name."""
    results = vt_data.get("last_analysis_results", {}) or {}
    names = [
        r.get("result") for r in results.values()
        if r.get("category") == "malicious" and r.get("result")
    ]
    if names:
        # The most frequently assigned label is the most reliable family name.
        top = max(set(names), key=names.count)
        return f"{top} ({malicious} engines)"
    return f"Malware detected ({malicious} engines)"


def _virustotal_key(user):
    """A user's own VirusTotal key takes precedence over the platform key, so a
    customer can use their own quota. Returns '' when neither is configured."""
    if user is not None and user.is_authenticated:
        try:
            from .models import UserIntegration
            config = UserIntegration.objects.filter(user=user).first()
            if config and config.virustotal_api_key.strip():
                return config.virustotal_api_key.strip()
        except Exception:
            logger.exception("Could not read the user's VirusTotal key; using the platform key")
    return settings.VIRUSTOTAL_API_KEY


class FileAnalysisView(APIView):
    permission_classes = [AllowAny]
    throttle_classes = SCAN_THROTTLES

    def post(self, request):
        file_obj = request.FILES.get("file", None)
        if not file_obj:
            return Response({"error": "Choose a file to scan."},
                            status=status.HTTP_400_BAD_REQUEST)

        if not file_obj.size:
            return Response({"error": "That file is empty."},
                            status=status.HTTP_400_BAD_REQUEST)

        if file_obj.size > MAX_UPLOAD_BYTES:
            return Response(
                {"error": f"File exceeds the {MAX_UPLOAD_BYTES // (1024 * 1024)} MB scan limit."},
                status=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            )

        # Calculate real SHA256 of the uploaded file
        sha256 = hashlib.sha256()
        for chunk in file_obj.chunks():
            sha256.update(chunk)
        file_hash = sha256.hexdigest()
        
        file_name = file_obj.name
        file_size_mb = round(file_obj.size / (1024 * 1024), 2)
        
        # Check extensions for high risk
        ext = file_name.split('.')[-1].lower() if '.' in file_name else ''
        is_dangerous = ext in ['exe', 'zip', 'scr', 'dll', 'bat', 'cmd', 'vbs', 'js', 'sh']
        
        vt_key = _virustotal_key(request.user)
        engines_total = 1
        detections_count = 1 if is_dangerous else 0

        # Defaults used when no VirusTotal key is configured, or the VT lookup fails/errors below.
        # Honest "unscanned" state — never a fabricated malware verdict.
        if is_dangerous:
            threat_name = "Potentially Unwanted File Type (unverified — no scan engine configured)"
            risk_score = 55.0
            risk_level = "Medium"
        else:
            threat_name = "Unscanned — no verdict available"
            risk_score = 0.0
            risk_level = "Unknown"
        sandbox_status = "Not scanned (VirusTotal API key not configured)"

        if vt_key:
            try:
                vt_resp = requests.get(
                    f"https://www.virustotal.com/api/v3/files/{file_hash}",
                    headers={"x-api-key": vt_key},
                    timeout=10,
                )

                if vt_resp.status_code == 200:
                    vt_data = vt_resp.json().get("data", {}).get("attributes", {})
                    stats = vt_data.get("last_analysis_stats", {})
                    malicious = stats.get("malicious", 0)
                    suspicious = stats.get("suspicious", 0)
                    total = sum(stats.values())

                    engines_total = total or 70
                    detections_count = malicious
                    is_dangerous = malicious > 0

                    # Detection *count* matters far more than the ratio: 5 of 70
                    # engines flagging a file is a serious verdict, but a raw
                    # 5/70 ratio would score it a misleading 7%.
                    if malicious >= 10:
                        risk_score, risk_level = 96.0, "Critical"
                    elif malicious >= 5:
                        risk_score, risk_level = 88.0, "Critical"
                    elif malicious >= 3:
                        risk_score, risk_level = 74.0, "High"
                    elif malicious >= 1:
                        # One or two hits are often false positives, but never "safe".
                        risk_score, risk_level = 52.0, "Medium"
                    elif suspicious >= 1:
                        risk_score, risk_level = 35.0, "Medium"
                    else:
                        risk_score, risk_level = 3.0, "Low"

                    threat_name = (
                        _vt_threat_label(vt_data, malicious)
                        if is_dangerous
                        else "No engine flagged this file"
                    )
                    sandbox_status = f"VirusTotal verified ({malicious}/{total} engines flagged)"

                elif vt_resp.status_code == 404:
                    # VirusTotal has never seen this hash. That is genuinely
                    # unknown, not clean — an unseen file is how novel malware
                    # arrives, so the extension heuristic stands on its own.
                    sandbox_status = "Unknown to VirusTotal (hash not in their corpus)"
                    threat_name = (
                        "Unrecognised file of a high-risk type — treat as untrusted"
                        if is_dangerous
                        else "Unscanned — this file is new to VirusTotal"
                    )

                elif vt_resp.status_code in (401, 403):
                    logger.error("VirusTotal rejected the API key (HTTP %s)", vt_resp.status_code)
                    sandbox_status = "Not scanned (VirusTotal rejected the configured API key)"

                elif vt_resp.status_code == 429:
                    logger.warning("VirusTotal quota exhausted")
                    sandbox_status = "Not scanned (VirusTotal request quota exhausted)"

                else:
                    logger.warning("Unexpected VirusTotal response: HTTP %s", vt_resp.status_code)
                    sandbox_status = f"Not scanned (VirusTotal returned HTTP {vt_resp.status_code})"

            except requests.Timeout:
                logger.warning("VirusTotal lookup timed out for %s", file_hash)
                sandbox_status = "Not scanned (VirusTotal did not respond in time)"
            except requests.RequestException:
                logger.exception("VirusTotal lookup failed for %s", file_hash)
                sandbox_status = "Not scanned (could not reach VirusTotal)"

        user = scan_log_user(request)
        ScanLog.objects.create(
            user=user,
            scan_type='FILE',
            input_content=f"[File Scan: {file_name}] Hash: {file_hash}",
            risk_score=risk_score,
            risk_level=risk_level
        )
        
        return Response({
            "fileName": file_name,
            "fileSize": f"{file_size_mb} MB",
            "isDangerous": is_dangerous,
            "threatName": threat_name,
            "hash": file_hash,
            "engines": engines_total,
            "detections": detections_count,
            "sandboxStatus": sandbox_status,
            "risk_score": risk_score,
            "risk_level": risk_level
        }, status=status.HTTP_200_OK)


import phonenumbers
# Aliased: `phonenumbers.timezone` would otherwise shadow django.utils.timezone
# for the whole module.
from phonenumbers import geocoder, carrier as phone_carrier, timezone as phone_timezone


class PhoneAnalysisView(APIView):
    permission_classes = [AllowAny]
    throttle_classes = SCAN_THROTTLES

    def post(self, request):
        phone = request.data.get("phone", "").strip()
        if not phone:
            return Response({"error": "Phone number is required"}, status=status.HTTP_400_BAD_REQUEST)
        
        # Real phone lookup using phonenumbers
        try:
            # Parse the phone number. We assume US if no country code provided
            if not phone.startswith('+'):
                parsed_phone = phonenumbers.parse(phone, "US")
            else:
                parsed_phone = phonenumbers.parse(phone, None)
            
            if not phonenumbers.is_valid_number(parsed_phone):
                return Response({"error": "Invalid phone number format. Include country code (e.g. +1)."}, status=status.HTTP_400_BAD_REQUEST)
                
            formatted_number = phonenumbers.format_number(parsed_phone, phonenumbers.PhoneNumberFormat.INTERNATIONAL)
            real_country = geocoder.description_for_number(parsed_phone, "en") or "Unknown Region"
            real_carrier = phone_carrier.name_for_number(parsed_phone, "en") or "Unknown Carrier"
            timezones = phone_timezone.time_zones_for_number(parsed_phone)
            tz_str = timezones[0] if timezones else "Unknown Timezone"
            number_type = phonenumbers.number_type(parsed_phone)
            
            # Map number type
            type_mapping = {
                phonenumbers.PhoneNumberType.MOBILE: "Mobile",
                phonenumbers.PhoneNumberType.FIXED_LINE: "Fixed Line",
                phonenumbers.PhoneNumberType.FIXED_LINE_OR_MOBILE: "Fixed Line / Mobile",
                phonenumbers.PhoneNumberType.TOLL_FREE: "Toll Free",
                phonenumbers.PhoneNumberType.PREMIUM_RATE: "Premium Rate",
                phonenumbers.PhoneNumberType.SHARED_COST: "Shared Cost",
                phonenumbers.PhoneNumberType.VOIP: "VoIP",
                phonenumbers.PhoneNumberType.PERSONAL_NUMBER: "Personal Number",
                phonenumbers.PhoneNumberType.PAGER: "Pager",
                phonenumbers.PhoneNumberType.UAN: "UAN",
                phonenumbers.PhoneNumberType.VOICEMAIL: "Voicemail"
            }
            real_type = type_mapping.get(number_type, "Unknown Type")
            
        except Exception as e:
            return Response({"error": f"Error parsing phone number: {str(e)}"}, status=status.HTTP_400_BAD_REQUEST)
            
        # Search ScamReport database for any reports matching this phone number
        from django.db.models import Q
        reports_qs = ScamReport.objects.filter(Q(url_or_email__icontains=phone) | Q(description__icontains=phone))
        reports_count = reports_qs.count()
        
        ipqs_api_key = settings.IPQS_API_KEY

        # Local reports alone are enough to raise suspicion even with no external
        # feed available; this is the floor every branch below builds on.
        local_score = min(99, 45 + reports_count * 15) if reports_count > 0 else 0
        num_type = real_type
        intel_source = 'local'

        if ipqs_api_key:
            intel_source = 'ipqs'
            api_url = f"https://www.ipqualityscore.com/api/json/phone/{ipqs_api_key}/{phone}"
            try:
                ipqs_response = requests.get(api_url, timeout=5).json()
                if ipqs_response.get("success"):
                    spam_score = ipqs_response.get("fraud_score", 0)
                    recent_abuse = ipqs_response.get("recent_abuse", False)
                    spammer = ipqs_response.get("spammer", False)
                    
                    if ipqs_response.get("carrier") and ipqs_response.get("carrier") != "N/A":
                        real_carrier = ipqs_response.get("carrier")
                    if ipqs_response.get("country"):
                        real_country = ipqs_response.get("country")
                        
                    if spammer or spam_score >= 85:
                        reputation = 'Dangerous'
                    elif recent_abuse or spam_score >= 60:
                        reputation = 'Suspicious'
                    else:
                        reputation = 'Clean'
                        
                    if ipqs_response.get("line_type") and ipqs_response.get("line_type") != "N/A":
                        num_type = ipqs_response.get("line_type")
                    
                    ai_assessment = "According to real-time threat intelligence: "
                    if reputation == 'Dangerous':
                        ai_assessment += f"This number has a high fraud score ({spam_score}) and is identified as a known spammer. "
                    elif reputation == 'Suspicious':
                        ai_assessment += f"This number shows signs of recent abuse (fraud score: {spam_score}). "
                    else:
                        ai_assessment += "No recent abuse or spam activity detected. "
                        
                    if reports_count > 0:
                        ai_assessment += f"Additionally, {reports_count} user(s) reported this number in our local database."
                        spam_score = min(99, spam_score + 15)  # Boost spam score if there are local reports
                else:
                    raise RuntimeError(ipqs_response.get("message", "API request failed"))
            except Exception:
                logger.exception("IPQualityScore lookup failed for %s", formatted_number)
                intel_source = 'local'
                spam_score = local_score
                reputation = 'Dangerous' if spam_score > 60 else ('Suspicious' if reports_count > 0 else 'Clean')
                ai_assessment = (
                    "Live reputation lookup is unavailable, so this verdict is based only on "
                    f"CyberSentinel's own reports ({reports_count} on record for this number)."
                )
        elif settings.ENABLE_PHONE_REPUTATION_SCRAPE:
            # Opt-in only: this parses a third-party page's markup, so it breaks
            # whenever they redesign. Never the default path.
            intel_source = 'community'
            clean_number = "".join(filter(str.isdigit, phone))
            spam_score = local_score
            reputation = 'Clean'
            ai_assessment = "No recent abuse or spam activity detected."
            try:
                scrape_response = requests.get(
                    f"https://www.shouldianswer.net/phone-number/{clean_number}",
                    headers={'User-Agent': 'CyberSentinel/1.0 (+https://cybersentinel.ai)'},
                    timeout=5,
                )
                match = re.search(r'<meta name="description" content="(.*?)"', scrape_response.text)
                if match:
                    desc = match.group(1).lower()
                    if any(w in desc for w in ("negative", "spam", "scam")):
                        spam_score = max(spam_score, 85)
                        reputation = 'Dangerous'
                        ai_assessment = "This number is flagged as negative or spam by the online community."
                    elif "neutral" in desc:
                        spam_score = max(spam_score, 45)
                        reputation = 'Suspicious'
                        ai_assessment = "This number has a neutral or mixed community reputation."
                    elif "positive" in desc:
                        ai_assessment = "This number is rated positive/safe by the online community."

                if reports_count > 0:
                    ai_assessment += f" {reports_count} CyberSentinel user(s) also reported this number."
            except requests.RequestException:
                logger.warning("Community reputation lookup failed for %s", formatted_number)
                intel_source = 'local'
                reputation = 'Dangerous' if spam_score > 60 else ('Suspicious' if reports_count > 0 else 'Clean')
                ai_assessment = (
                    "Community reputation lookup is unavailable, so this verdict is based only on "
                    f"CyberSentinel's own reports ({reports_count} on record for this number)."
                )
        else:
            # No external feed configured — say so plainly rather than implying a
            # clean number was verified against a threat database.
            spam_score = local_score
            reputation = 'Dangerous' if spam_score > 60 else ('Suspicious' if reports_count > 0 else 'Unverified')
            if reports_count > 0:
                ai_assessment = (
                    f"{reports_count} CyberSentinel user(s) reported this number. "
                    "No external reputation feed is configured, so this reflects community reports only."
                )
            else:
                ai_assessment = (
                    "No external phone-reputation feed is configured and no CyberSentinel user has "
                    "reported this number. That is not the same as verified-safe — set IPQS_API_KEY "
                    "to enable live reputation scoring."
                )

        # Retrieve comments from database reports
        community_comments = []
        if reports_count > 0:
            for r in reports_qs[:5]:
                author = r.reported_by.username if r.reported_by else "Anonymous"
                text = r.description[:100] + ('...' if len(r.description) > 100 else '')
                date_str = r.created_at.strftime("%Y-%m-%d")
                community_comments.append({"author": author, "text": text, "date": date_str})

        # Phone lookups are scans too — logging them keeps the dashboard,
        # reports, and per-tool usage metrics consistent across every tool.
        if spam_score >= 80:
            risk_level = "Critical"
        elif spam_score >= 60:
            risk_level = "High"
        elif spam_score >= 30:
            risk_level = "Medium"
        elif intel_source == 'local' and reports_count == 0:
            risk_level = "Unknown"
        else:
            risk_level = "Low"

        user = scan_log_user(request)
        ScanLog.objects.create(
            user=user,
            scan_type='PHONE',
            input_content=f"[Phone Lookup: {formatted_number}]",
            risk_score=float(spam_score),
            risk_level=risk_level,
        )

        last_reported = "N/A"
        if reports_count > 0:
            latest = reports_qs.order_by('-created_at').first()
            if latest:
                last_reported = latest.created_at.strftime("%Y-%m-%d")

        return Response({
            "number": formatted_number,
            "country": f"{real_country} ({tz_str})",
            "carrier": real_carrier,
            "type": num_type,
            "reputation": reputation,
            "spamScore": spam_score,
            "reports": reports_count,
            "lastReported": last_reported,
            "aiAssessment": ai_assessment,
            "intelSource": intel_source,
            "risk_level": risk_level,
            "communityComments": community_comments
        }, status=status.HTTP_200_OK)
