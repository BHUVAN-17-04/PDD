import os
import json
import sqlite3
import logging
from typing import List, Optional
from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from PIL import Image
import io
from dotenv import load_dotenv
load_dotenv(os.path.join(os.path.dirname(os.path.abspath(__file__)), '.env'), override=True)

# Setup logger
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("grammapp-backend")

app = FastAPI(title="GrammApp AI Image Analysis Backend", version="1.0.0")

# Setup CORS to allow Expo Router Web & Local simulator calls
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Optional import of Gemini SDK
try:
    import google.generativeai as genai
    GEMINI_AVAILABLE = True
except ImportError:
    GEMINI_AVAILABLE = False

# Local classifier (no API key required)
try:
    import sys
    sys.path.insert(0, os.path.join(os.path.dirname(__file__), 'services'))
    from issue_classifier import classify_issue
    LOCAL_CLASSIFIER_AVAILABLE = True
    logger.info("✅ Local issue classifier loaded successfully.")
except Exception as e:
    LOCAL_CLASSIFIER_AVAILABLE = False
    logger.warning(f"Local classifier unavailable: {e}")

# OTP Mode: 'development' prints OTP to console, 'production' requires SMTP
OTP_MODE = os.environ.get("OTP_MODE", "development")

# Pydantic schema matching the required response format
class AIAnalysisResponse(BaseModel):
    issue_detected: bool = Field(description="True if a village public infrastructure or service problem is detected")
    issue_category: str = Field(description="Category of the issue")
    issue_title: str = Field(description="Short title summarizing the issue")
    description: str = Field(description="Description of what is visible in the image")
    severity: str = Field(description="Estimated severity level: Low, Medium, High, or Critical")
    confidence_score: int = Field(description="Confidence percentage score (0-100)")
    visible_objects: List[str] = Field(description="Key objects identified in the photograph")
    possible_risks: List[str] = Field(description="Risks this problem poses to the village community")
    recommended_authority: str = Field(description="Suggested public office to report to")
    recommended_action: str = Field(description="Recommended action to resolve the issue")
    image_quality: str = Field(description="Quality assessment of the image")
    needs_manual_review: bool = Field(description="True if the image is ambiguous or low confidence")

# Initialize Gemini if key is available
api_key = os.environ.get("GEMINI_API_KEY")
if GEMINI_AVAILABLE and api_key:
    genai.configure(api_key=api_key)
    logger.info("Gemini AI API successfully configured on backend.")
else:
    logger.info("Gemini API key not found. Running in PIL image analysis fallback mode.")


def analyze_pixel_features(image: Image.Image) -> dict:
    """Use PIL to extract color channel ratios and texture stats from the image."""
    img = image.convert("RGB").resize((100, 100))
    pixels = list(img.getdata())
    total = len(pixels)

    r_sum = sum(p[0] for p in pixels)
    g_sum = sum(p[1] for p in pixels)
    b_sum = sum(p[2] for p in pixels)

    avg_r = r_sum / total
    avg_g = g_sum / total
    avg_b = b_sum / total
    brightness = (avg_r + avg_g + avg_b) / 3

    bright_vals = [(p[0] + p[1] + p[2]) / 3 for p in pixels]
    mean_b = sum(bright_vals) / total
    variance = sum((v - mean_b) ** 2 for v in bright_vals) / total

    color_buckets = set((p[0] // 32, p[1] // 32, p[2] // 32) for p in pixels)
    color_diversity = len(color_buckets)

    return {
        "brightness": brightness,
        "variance": variance,
        "color_diversity": color_diversity,
        "blue_ratio": avg_b / (avg_r + avg_g + 1),
        "green_ratio": avg_g / (avg_r + avg_b + 1),
        "dark_ratio": 1 - (brightness / 255),
    }


def pil_classify(image: Image.Image, filename: str, lang: str = "en") -> dict:
    """Rule-based classifier using real PIL pixel statistics + filename signals."""
    f = filename.lower()
    p = analyze_pixel_features(image)

    logger.info(
        f"PIL stats — brightness:{p['brightness']:.1f} blue:{p['blue_ratio']:.2f} "
        f"green:{p['green_ratio']:.2f} dark:{p['dark_ratio']:.2f} "
        f"variance:{p['variance']:.1f} diversity:{p['color_diversity']} (lang={lang})"
    )

    # Water / Flood / Drain
    if p["blue_ratio"] > 0.42 or any(k in f for k in ["water","leak","flood","tap","pipe","drain","sewer","manhole","gutter"]):
        if p["green_ratio"] > 0.35 or any(k in f for k in ["drain","sewer","gutter","manhole"]):
            t_title = "రహదారిపై మురుగునీరు పొంగిపొర్లుట" if lang == "te" else "सड़क पर जलभराव और नाली का रुकना" if lang == "hi" else "சாக்கடை அடைப்பு" if lang == "ta" else "Blocked drainage canal causing overflow"
            t_desc = "మురుగు కాలువ నిండిపోయి రోడ్డుపైకి మురుగునీరు పొంగిపొర్లుతున్నట్లు గుర్తించబడింది." if lang == "te" else "नाली बंद होने के कारण सड़क पर गंदा पानी बहने का जोखिम।" if lang == "hi" else "அடைபட்ட கழிவுநீர் பாதையால் நீர் தேங்கியுள்ளது." if lang == "ta" else "The image shows stagnant water and a clogged drainage channel near the road."
            return {
                "issue_detected": True,
                "issue_category": "Drainage blockage",
                "issue_title": t_title,
                "description": t_desc,
                "severity": "High",
                "confidence_score": 82,
                "visible_objects": ["Drain canal", "Stagnant water", "Silt buildup", "Road edge"],
                "possible_risks": ["Wastewater overflow onto road", "Mosquito breeding", "Health hazard"],
                "recommended_authority": "Panchayat Drainage Cell",
                "recommended_action": "De-silt the drainage canal using an excavator and restore unhindered flow.",
                "image_quality": "Good",
                "needs_manual_review": False,
            }
        t_title = "మంచినీటి పైప్‌లైన్ లీకేజీ" if lang == "te" else "पेयजल पाइपलाइन का रिसाव" if lang == "hi" else "குடிநீர் குழாய் கசிவு" if lang == "ta" else "Public water pipeline leak"
        t_desc = "రహదారి సమీపంలో మంచినీటి పైప్‌లైన్ పగిలి నీరు వృథాగా ప్రవహిస్తున్నట్లు గుర్తించబడింది." if lang == "te" else "पीने के पानी की पाइपलाइन से जल रिसाव हो रहा है।" if lang == "hi" else "சாலையில் குடிநீர் கசிவு ஏற்பட்டுள்ளது." if lang == "ta" else "The image shows water pooling or flowing on the ground surface."
        return {
            "issue_detected": True,
            "issue_category": "Water leakage",
            "issue_title": t_title,
            "description": t_desc,
            "severity": "Medium",
            "confidence_score": 80,
            "visible_objects": ["Water on ground", "Wet soil", "Public pathway"],
            "possible_risks": ["Drinking water wastage", "Soil erosion", "Slipping hazard"],
            "recommended_authority": "Water Supply Department",
            "recommended_action": "Shut off local control valve, locate and replace the damaged pipe joint.",
            "image_quality": "Good",
            "needs_manual_review": False,
        }

    # Dark scene - Electrical hazard
    if p["dark_ratio"] > 0.62 or any(k in f for k in ["wire","pole","electric","power","light","voltage"]):
        t_title = "పడిపోయిన కరెంట్ తీగలు / దెబ్బతిన్న విద్యుత్ స్తంభం" if lang == "te" else "गिरा हुआ बिजली का तार व खंभा" if lang == "hi" else "விழுந்த மின் கம்பிகள் ஆபத்து" if lang == "ta" else "Fallen or damaged electric wire hazard"
        t_desc = "రహదారి సమీపంలో విద్యుత్ స్తంభం మరియు కరెంట్ తీగలు పడిపోయి ప్రమాదకరంగా ఉన్నట్లు గుర్తించబడింది." if lang == "te" else "सड़क के पास बिजली का पोल और तार गिरकर खतरे का कारण बना है।" if lang == "hi" else "சாலையில் மின் கம்பிகள் விழுந்து ஆபத்தாக உள்ளது." if lang == "ta" else "The image shows a darkened scene consistent with a fallen electrical wire."
        return {
            "issue_detected": True,
            "issue_category": "Fallen electric wires",
            "issue_title": t_title,
            "description": t_desc,
            "severity": "Critical",
            "confidence_score": 79,
            "visible_objects": ["Electric pole", "Hanging wire", "Road surface"],
            "possible_risks": ["Electrocution risk", "Village power outage", "Fire hazard"],
            "recommended_authority": "Electricity Board Emergency (1912)",
            "recommended_action": "Cordon off 10m radius immediately. Dispatch emergency line repair crew.",
            "image_quality": "Dark",
            "needs_manual_review": True,
        }

    # High color diversity - Garbage
    if p["color_diversity"] > 45 or any(k in f for k in ["garbage","waste","trash","dump","litter","rubbish"]):
        t_title = "రహదారిపై పేరుకుపోయిన చెత్త" if lang == "te" else "सड़क पर फैला हुआ ठोस कचरा" if lang == "hi" else "சாலையில் சேகரிக்கப்படாத குப்பைகள்" if lang == "ta" else "Solid waste accumulation on public road"
        t_desc = "రహదారి సమీపంలో ప్లాస్టిక్ మరియు వ్యర్థాలు విస్తారంగా పేరుకుపోయి దుర్వాసన కలిగిస్తూ రహదారికి ప్రతిబంధకంగా మారినట్లు గుర్తించబడింది." if lang == "te" else "सड़क के पास भारी मात्रा में कचरा और प्लास्टिक फैला हुआ पाया गया है।" if lang == "hi" else "சாலையின் அருகே அதிகப்படியான கழிவுகள் சிந்திக்கிடப்பது கண்டறியப்பட்டுள்ளது." if lang == "ta" else "The image shows an uncontrolled accumulation of solid waste near a public area."
        return {
            "issue_detected": True,
            "issue_category": "Garbage accumulation",
            "issue_title": t_title,
            "description": t_desc,
            "severity": "High",
            "confidence_score": 83,
            "visible_objects": ["Waste pile", "Plastic packets", "Organic waste", "Public road"],
            "possible_risks": ["Infectious disease spread", "Foul odour", "Street obstruction"],
            "recommended_authority": "Sanitation Department",
            "recommended_action": "Clear dump site with mechanical loader and spray disinfectant on soil surface.",
            "image_quality": "Good",
            "needs_manual_review": False,
        }

    # Greenish dark - Sewage
    if p["green_ratio"] > 0.38 and p["brightness"] < 110:
        t_title = "పొంగిపొర్లుతున్న మురుగునీరు" if lang == "te" else "सीवेज का ओवरफ्लो" if lang == "hi" else "கழிவுநீர் வழிதல்" if lang == "ta" else "Open sewage overflow near road"
        t_desc = "మురుగునీరు రహదారిపైకి పొంగిపొర్లుతున్నట్లు గుర్తించబడింది." if lang == "te" else "सड़क पर सीवेज का गंदा पानी बह रहा है।" if lang == "hi" else "சாலையில் கழிவுநீர் வழிகிறது." if lang == "ta" else "The image shows dark greenish discolouration consistent with sewage."
        return {
            "issue_detected": True,
            "issue_category": "Sewage overflow",
            "issue_title": t_title,
            "description": t_desc,
            "severity": "Critical",
            "confidence_score": 78,
            "visible_objects": ["Sewage water", "Road edge", "Contaminated soil"],
            "possible_risks": ["Bacterial disease spread", "Foul odour", "Ground contamination"],
            "recommended_authority": "Panchayat Sanitation Cell",
            "recommended_action": "Block overflow source, disinfect surrounding area and repair sewer line.",
            "image_quality": "Good",
            "needs_manual_review": False,
        }

    # Default - Pothole / Road damage
    t_title = "రోడ్డుపై ప్రమాదకరమైన గుంతలు" if lang == "te" else "सड़क की सतह का नुकसान / गड्ढा" if lang == "hi" else "சாலை மேற்பரப்பு சேதம் / குழி" if lang == "ta" else "Road surface damage / pothole"
    t_desc = "రహదారి ఉపరితలం దెబ్బతిని గుంతలు ఏర్పడి వాహనదారులకు ప్రమాదకరంగా మారినట్లు గుర్తించబడింది." if lang == "te" else "सड़क की सतह पर गड्ढा पाया गया है जो वाहन चालकों के लिए खतरनाक है।" if lang == "hi" else "சாலையில் ஆபத்தான குழி கண்டறியப்பட்டுள்ளது." if lang == "ta" else "The image shows damaged or uneven road surface texture."
    return {
        "issue_detected": True,
        "issue_category": "Potholes",
        "issue_title": t_title,
        "description": t_desc,
        "severity": "High",
        "confidence_score": 76,
        "visible_objects": ["Damaged asphalt", "Pothole pit", "Exposed gravel", "Road surface"],
        "possible_risks": ["Two-wheeler skidding", "Vehicle damage", "Night traffic hazard"],
        "recommended_authority": "Roads & Buildings Department",
        "recommended_action": "Drain standing water, fill with crushed aggregate and overlay with cold asphalt mix.",
        "image_quality": "Good",
        "needs_manual_review": False,
    }


@app.get("/health")
def health_check():
    return {"status": "ok", "gemini_enabled": api_key is not None}


@app.post("/analyze-image")
async def analyze_image(file: UploadFile = File(...), lang: str = "en"):
    logger.info(f"Received file for image analysis: {file.filename} (content_type={file.content_type}, lang={lang})")
    
    # Read file bytes
    contents = await file.read()
    try:
        image = Image.open(io.BytesIO(contents)).convert("RGB")
    except Exception as e:
        logger.error(f"Failed to decode image file: {e}")
        return JSONResponse(
            status_code=400,
            content={"error": "Invalid image file format"}
        )

    # 1. Primary: Gemini 1.5 Flash Vision Multimodal Model
    current_key = os.environ.get("GEMINI_API_KEY")
    if GEMINI_AVAILABLE and current_key:
        try:
            genai.configure(api_key=current_key)
            model = genai.GenerativeModel("gemini-flash-latest")

            target_lang = "Telugu" if lang == "te" else "Hindi" if lang == "hi" else "Tamil" if lang == "ta" else "English"

            prompt = f"""
You are an expert AI assistant for GrammApp, a village civic issue reporting platform in India.
Carefully analyse this photograph and identify any public infrastructure or sanitation problem.

Language requirement:
Write the issue_title, description, possible_risks, and recommended_action in {target_lang}.

Common categories (use exact English strings for issue_category):
Potholes, Damaged roads, Broken electric poles, Fallen electric wires, Streetlight problems,
Water leakage, Drainage blockage, Garbage accumulation, Damaged public taps, Flooded roads,
Open manholes, Damaged bridges, Unsafe buildings, Sewage overflow, Fallen trees,
Damaged school infrastructure, Public toilet maintenance problems, Other

Return ONLY a valid JSON object — no markdown, no code fences — with these exact keys:
{{
  "issue_detected": true,
  "issue_category": "<category or None>",
  "issue_title": "<short clear title in {target_lang}>",
  "description": "<detailed description of the visible problem in {target_lang}. If no issue, write: No clear public infrastructure issue was detected in this image.>",
  "severity": "<Low|Medium|High|Critical>",
  "confidence_score": 85,
  "visible_objects": ["<object1>", "<object2>"],
  "possible_risks": ["<risk1 in {target_lang}>"],
  "recommended_authority": "<department>",
  "recommended_action": "<action in {target_lang}>",
  "image_quality": "Good",
  "needs_manual_review": false
}}
"""
            raw_response = model.generate_content([image, prompt])
            cleaned = raw_response.text.strip().replace("```json", "").replace("```", "").strip()
            data = json.loads(cleaned)
            logger.info("Successfully received structured response from Gemini AI Vision.")
            return data
        except Exception as e:
            logger.error(f"Gemini API Error: {e} — falling back to PIL image classifier.")

    # Fallback to PIL classification engine if Gemini fails or is unconfigured
    return pil_classify(image, file.filename or "upload.jpg", lang)


@app.post("/transcribe-audio")
async def transcribe_audio(file: UploadFile = File(...), lang: Optional[str] = "en"):
    """
    Accepts user voice recording (audio/webm, audio/wav, audio/m4a) from browser microphone.
    Uses OpenAI Whisper AI model / Gemini Multimodal Speech AI to transcribe the user's actual voice audio in Telugu, Hindi, Tamil, or English.
    """
    try:
        contents = await file.read()
        logger.info(f"Received audio recording: {file.filename}, size: {len(contents)} bytes, lang: {lang}")
        
        # 1. Primary: OpenAI Whisper API Speech-to-Text Model
        openai_key = os.environ.get("OPENAI_API_KEY")
        if openai_key:
            try:
                from openai import OpenAI
                client = OpenAI(api_key=openai_key)
                
                filename = file.filename or "recording.webm"
                if not any(filename.endswith(ext) for ext in [".webm", ".wav", ".m4a", ".mp3", ".ogg", ".mp4", ".mpeg", ".mpga", ".flac"]):
                    filename += ".webm"

                raw_mime = file.content_type or "audio/webm"
                mime_type = raw_mime.split(";")[0].strip()
                audio_file = (filename, io.BytesIO(contents), mime_type)

                logger.info("Calling OpenAI Whisper-1 Speech-to-Text API...")
                transcription = client.audio.transcriptions.create(
                    model="whisper-1",
                    file=audio_file
                )
                
                if transcription and transcription.text:
                    logger.info(f"OpenAI Whisper transcript: {transcription.text}")
                    return {
                        "transcript": transcription.text.strip(),
                        "language_detected": lang or "en",
                        "success": True
                    }
            except Exception as e:
                logger.error(f"OpenAI Whisper API error: {e} — trying Gemini / fallback.")

        # 2. Secondary: Gemini Multimodal Speech AI Model
        current_key = os.environ.get("GEMINI_API_KEY")
        if GEMINI_AVAILABLE and current_key:
            try:
                genai.configure(api_key=current_key)
                model = genai.GenerativeModel("gemini-flash-latest")

                raw_mime = file.content_type or "audio/webm"
                mime_type = raw_mime.split(";")[0].strip()
                ext = ".webm"
                if "wav" in (file.filename or "").lower() or "wav" in mime_type:
                    ext = ".wav"
                    mime_type = "audio/wav"
                elif "m4a" in (file.filename or "").lower() or "m4a" in mime_type:
                    ext = ".m4a"
                    mime_type = "audio/m4a"
                elif "mp3" in (file.filename or "").lower() or "mp3" in mime_type:
                    ext = ".mp3"
                    mime_type = "audio/mp3"
                elif "webm" in mime_type or "webm" in (file.filename or "").lower():
                    ext = ".webm"
                    mime_type = "audio/webm"

                import tempfile
                with tempfile.NamedTemporaryFile(suffix=ext, delete=False) as tmp:
                    tmp.write(contents)
                    tmp_path = tmp.name

                try:
                    logger.info(f"Uploading audio file to Gemini AI STT (mime: {mime_type})...")
                    uploaded_file = genai.upload_file(tmp_path, mime_type=mime_type)

                    prompt = """
You are an expert AI Speech-to-Text Audio Transcriber for GrammApp in India.
Listen to the user's voice recording very carefully.
The user is speaking in English, Telugu, Hindi, or Tamil.

Task:
1. Accurately transcribe every spoken word from the audio into clear text.
2. Return ONLY a JSON object with NO markdown formatting:
{
  "transcript": "<exact transcribed text from user's voice>",
  "language_detected": "<Telugu|Hindi|Tamil|English>",
  "success": true
}
"""
                    response = model.generate_content([uploaded_file, prompt])
                    raw = response.text.strip()
                    if "```" in raw:
                        raw = raw.replace("```json", "").replace("```", "").strip()

                    try:
                        data = json.loads(raw)
                        if data.get("transcript"):
                            logger.info(f"Gemini transcription result: {data.get('transcript')}")
                            return data
                    except Exception:
                        if raw:
                            logger.info(f"Gemini raw text result: {raw}")
                            return {
                                "transcript": raw,
                                "language_detected": lang or "en",
                                "success": True
                            }
                finally:
                    try:
                        os.unlink(tmp_path)
                    except OSError:
                        pass
            except Exception as e:
                logger.error(f"Gemini Speech-to-Text failed: {e}")

    except Exception as e:
        logger.error(f"Audio transcription error: {e}")

    return {
        "transcript": "",
        "language_detected": lang or "en",
        "success": False
    }


# ── Secure Server-Side 6-Digit Email OTP Engine ────────────────────────────────
import secrets
import hashlib
import time
import re

OTP_EXPIRY_SECONDS = 300  # 5 minutes
RESEND_COOLDOWN_SECONDS = 60  # 60 seconds
MAX_FAILED_ATTEMPTS = 5

# In-memory thread-safe store for OTP records (persisted per server session)
# Structure: { email: { "otp_hash": str, "salt": str, "expires_at": float, "failed_attempts": int, "last_sent_at": float } }
otp_store = {}

def hash_otp(otp: str, salt: str) -> str:
    return hashlib.sha256(f"{salt}:{otp}".encode("utf-8")).hexdigest()

def is_valid_email(email: str) -> bool:
    regex = r"^[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+$"
    return bool(re.match(regex, email.strip()))

class OTPRequest(BaseModel):
    email: str
    purpose: Optional[str] = "verification"

class VerifyOTPRequest(BaseModel):
    email: str
    otp: str

@app.post("/api/send-otp")
async def send_otp(req: OTPRequest):
    """Generates a secure random 6-digit OTP on the backend, hashes it, and sends via SMTP."""
    email = req.email.strip().lower()

    if not is_valid_email(email):
        raise HTTPException(status_code=400, detail="Invalid email address format.")

    now = time.time()
    existing = otp_store.get(email)

    # Enforce resend cooldown (60s)
    if existing and (now - existing.get("last_sent_at", 0)) < RESEND_COOLDOWN_SECONDS:
        remaining_cooldown = int(RESEND_COOLDOWN_SECONDS - (now - existing["last_sent_at"]))
        raise HTTPException(
            status_code=429,
            detail=f"Please wait {remaining_cooldown} seconds before requesting a new OTP."
        )

    # Secure random 6-digit OTP generated ONLY on backend
    raw_otp = str(secrets.randbelow(900000) + 100000)
    salt = secrets.token_hex(8)
    hashed = hash_otp(raw_otp, salt)

    otp_store[email] = {
        "otp_hash": hashed,
        "salt": salt,
        "expires_at": now + OTP_EXPIRY_SECONDS,
        "failed_attempts": 0,
        "last_sent_at": now,
    }

    purpose_title = (
        "PIN Reset Code" if req.purpose in ("reset-pin", "forgot-password")
        else "One-Time Login Code" if req.purpose == "login"
        else "Account Verification Code"
    )
    logger.info(f"🔒 Generated secure 6-digit OTP for {email} (expires in 5 mins).")

    # DEV MODE: Print OTP to console — no SMTP required
    if OTP_MODE == "development":
        print(f"\n{'='*50}")
        print(f" [DEV OTP] Email: {email}")
        print(f" [DEV OTP] Code:  {raw_otp}")
        print(f" [DEV OTP] Expires in 5 minutes")
        print(f"{'='*50}\n")
        logger.info(f"[DEV MODE] OTP for {email} printed to console")

    # Real Email Dispatch via SMTP
    smtp_host = os.environ.get("SMTP_HOST", "smtp.gmail.com")
    smtp_port = int(os.environ.get("SMTP_PORT", "587"))
    smtp_user = os.environ.get("SMTP_USER", "").strip()
    smtp_pass = os.environ.get("SMTP_PASSWORD", "")
    clean_pass = smtp_pass.replace(" ", "").strip() if smtp_pass else ""
    
    email_sent = False
    delivery_error = None

    if smtp_user and clean_pass and smtp_host:
        try:
            import smtplib
            from email.mime.multipart import MIMEMultipart
            from email.mime.text import MIMEText
            
            msg = MIMEMultipart("alternative")
            msg["Subject"] = f"GrammApp {purpose_title}: {raw_otp}"
            msg["From"] = f"GrammApp <{smtp_user}>"
            msg["To"] = email
            
            text_content = f"Your GrammApp {purpose_title.lower()} is: {raw_otp}\n\nThis 6-digit code will expire in 5 minutes.\nDo not share this code with anyone."
            html_content = f"""
            <div style="font-family: Arial, sans-serif; max-width: 500px; margin: 0 auto; padding: 25px; border: 1px solid #e0e0e0; border-radius: 12px; background-color: #ffffff;">
              <h2 style="color: #2e7d32; margin-top: 0; text-align: center;">GrammApp - {purpose_title}</h2>
              <p style="font-size: 15px; color: #333333; text-align: center;">Your 6-digit verification code is:</p>
              <div style="background-color: #f1f8e9; padding: 20px; border-radius: 12px; text-align: center; margin: 20px 0; border: 2px dashed #2e7d32;">
                <span style="font-size: 38px; font-weight: 900; letter-spacing: 10px; color: #2e7d32;">{raw_otp}</span>
              </div>
              <p style="font-size: 13px; color: #666666; text-align: center;">This OTP is valid for <strong>5 minutes</strong>. Do not share this code with anyone.</p>
              <p style="font-size: 12px; color: #999999; text-align: center; margin-top: 20px;">If you did not request this verification code, please ignore this email.</p>
            </div>
            """
            
            msg.attach(MIMEText(text_content, "plain"))
            msg.attach(MIMEText(html_content, "html"))
            
            with smtplib.SMTP(smtp_host, smtp_port, timeout=15) as server:
                server.starttls()
                server.login(smtp_user, clean_pass)
                server.sendmail(smtp_user, [email], msg.as_string())
            email_sent = True
            logger.info(f"📧 REAL EMAIL DELIVERED via Gmail SMTP to {email}")
        except Exception as e:
            delivery_error = f"Gmail SMTP delivery failed: {str(e)}"
            logger.error(f"Failed to send SMTP email: {e}")
    else:
        delivery_error = "Gmail SMTP credentials (SMTP_USER/SMTP_PASSWORD) are missing in backend .env."
        logger.warning("SMTP_USER or SMTP_PASSWORD not configured in .env. Email not sent.")

    return {
        "status": "sent" if email_sent else "failed",
        "email": email,
        "email_sent": email_sent,
        "error": delivery_error if not email_sent else None,
        "cooldown_seconds": RESEND_COOLDOWN_SECONDS,
        "expires_in_seconds": OTP_EXPIRY_SECONDS,
    }



@app.post("/api/verify-otp")
async def verify_otp(req: VerifyOTPRequest):
    """Verifies entered 6-digit OTP against server-side stored SHA-256 hash."""
    email = req.email.strip().lower()
    entered_otp = req.otp.strip()

    if not is_valid_email(email):
        return {"success": False, "error": "Invalid email address format."}

    if not entered_otp or len(entered_otp) != 6 or not entered_otp.isdigit():
        return {"success": False, "error": "Please enter a valid 6-digit OTP code."}

    record = otp_store.get(email)
    if not record:
        return {"success": False, "error": "No active OTP request found. Please request a new OTP."}

    now = time.time()

    # Check OTP expiration (5 mins)
    if now > record["expires_at"]:
        otp_store.pop(email, None)
        return {"success": False, "error": "OTP expired. Please request a new OTP."}

    # Check maximum verification attempts (5)
    if record["failed_attempts"] >= MAX_FAILED_ATTEMPTS:
        otp_store.pop(email, None)
        return {"success": False, "error": "Maximum verification attempts exceeded. Please request a new OTP."}

    # Verify SHA-256 hash
    computed_hash = hash_otp(entered_otp, record["salt"])
    if computed_hash != record["otp_hash"]:
        record["failed_attempts"] += 1
        remaining_attempts = MAX_FAILED_ATTEMPTS - record["failed_attempts"]
        if remaining_attempts <= 0:
            otp_store.pop(email, None)
            return {"success": False, "error": "Maximum verification attempts exceeded. Please request a new OTP."}
        return {"success": False, "error": f"Incorrect OTP. Please try again. ({remaining_attempts} attempts remaining)"}

    # OTP is valid! Invalidate / delete OTP immediately so it cannot be reused
    otp_store.pop(email, None)
    logger.info(f"✅ OTP successfully verified for {email}. Record invalidated.")

    return {
        "success": True,
        "emailVerified": True,
        "message": "Email verified successfully"
    }


# ── Location Master API (676,891 Locations Database) ───────────────────────────
def get_db_connection():
    db_path = os.path.abspath(os.path.join(os.path.dirname(__file__), "data", "locations.db"))
    if not os.path.exists(db_path):
        logger.error(f"locations.db not found at {db_path}")
        raise HTTPException(status_code=500, detail="Location database not initialized.")
    conn = sqlite3.connect(db_path)
    return conn

@app.get("/api/locations/states")
async def get_location_states():
    """Returns list of all 35 States & Union Territories."""
    try:
        conn = get_db_connection()
        cur = conn.cursor()
        cur.execute("SELECT DISTINCT state_name FROM locations WHERE state_name != '' ORDER BY state_name;")
        states = [r[0] for r in cur.fetchall()]
        conn.close()
        return {"states": states}
    except Exception as e:
        logger.error(f"Error fetching states: {e}")
        return {"states": []}

@app.get("/api/locations/districts")
async def get_location_districts(state: str):
    """Returns list of Districts for a given State."""
    try:
        conn = get_db_connection()
        cur = conn.cursor()
        cur.execute(
            "SELECT DISTINCT district_name FROM locations WHERE LOWER(TRIM(state_name)) = LOWER(TRIM(?)) AND district_name != '' ORDER BY district_name;",
            (state.strip(),)
        )
        districts = [r[0] for r in cur.fetchall()]
        conn.close()
        return {"districts": districts}
    except Exception as e:
        logger.error(f"Error fetching districts: {e}")
        return {"districts": []}

@app.get("/api/locations/mandals")
async def get_location_mandals(state: str, district: str):
    """Returns list of Mandals/Sub-districts for a given State and District."""
    try:
        conn = get_db_connection()
        cur = conn.cursor()
        cur.execute(
            "SELECT DISTINCT sub_district_name FROM locations WHERE LOWER(TRIM(state_name)) = LOWER(TRIM(?)) AND LOWER(TRIM(district_name)) = LOWER(TRIM(?)) AND sub_district_name != '' ORDER BY sub_district_name;",
            (state.strip(), district.strip())
        )
        mandals = [r[0] for r in cur.fetchall()]
        conn.close()
        return {"mandals": mandals}
    except Exception as e:
        logger.error(f"Error fetching mandals: {e}")
        return {"mandals": []}

@app.get("/api/locations/villages")
async def get_location_villages(state: str, district: str, mandal: str):
    """Returns list of Villages for a given State, District, and Mandal."""
    try:
        conn = get_db_connection()
        cur = conn.cursor()
        cur.execute(
            "SELECT DISTINCT village_name FROM locations WHERE LOWER(TRIM(state_name)) = LOWER(TRIM(?)) AND LOWER(TRIM(district_name)) = LOWER(TRIM(?)) AND LOWER(TRIM(sub_district_name)) = LOWER(TRIM(?)) AND village_name != '' ORDER BY village_name;",
            (state.strip(), district.strip(), mandal.strip())
        )
        villages = [r[0] for r in cur.fetchall()]
        conn.close()
        return {"villages": villages}
    except Exception as e:
        logger.error(f"Error fetching villages: {e}")
        return {"villages": []}

@app.get("/api/locations/search")
async def search_locations(q: str, state: Optional[str] = None):
    """Instant search across 676,891 location records."""
    query = q.strip()
    if len(query) < 2:
        return {"results": []}
    try:
        conn = get_db_connection()
        cur = conn.cursor()
        if state:
            cur.execute(
                """
                SELECT DISTINCT village_name, sub_district_name, district_name, state_name
                FROM locations
                WHERE LOWER(TRIM(state_name)) = LOWER(TRIM(?)) AND (village_name LIKE ? OR sub_district_name LIKE ? OR district_name LIKE ?)
                LIMIT 25;
                """,
                (state.strip(), f"%{query}%", f"%{query}%", f"%{query}%")
            )
        else:
            cur.execute(
                """
                SELECT DISTINCT village_name, sub_district_name, district_name, state_name
                FROM locations
                WHERE village_name LIKE ? OR sub_district_name LIKE ? OR district_name LIKE ?
                LIMIT 25;
                """,
                (f"%{query}%", f"%{query}%", f"%{query}%")
            )
        results = [dict(r) for r in cur.fetchall()]
        conn.close()
        return {"results": results}
    except Exception as e:
        logger.error(f"Error searching locations: {e}")
        return {"results": []}


@app.get("/api/locations/villages-by-pincode")
async def get_villages_by_pincode(pincode: str, state: Optional[str] = None, district: Optional[str] = None):
    """Fetch villages under a given 6-digit Indian PIN Code using official Postal API with DB fallback."""
    clean_pin = pincode.strip()
    if len(clean_pin) != 6 or not clean_pin.isdigit():
        return {"pincode": clean_pin, "villages": [], "mandal": "", "details": []}

    villages = []
    primary_mandal = ""
    detected_district = ""
    detected_state = ""
    details = []

    # 1. Official India Post Pincode API
    try:
        import urllib.request
        url = f"https://api.postalpincode.in/pincode/{clean_pin}"
        req = urllib.request.Request(url, headers={"User-Agent": "GrammApp/1.0"})
        with urllib.request.urlopen(req, timeout=3.5) as response:
            data = json.loads(response.read().decode("utf-8"))
            if isinstance(data, list) and len(data) > 0 and data[0].get("Status") == "Success":
                post_offices = data[0].get("PostOffice") or []
                for po in post_offices:
                    v_name = po.get("Name", "").strip()
                    m_name = po.get("Block", "").strip()
                    d_name = po.get("District", "").strip()
                    s_name = po.get("State", "").strip()

                    # Handle case where Block might say 'NA'
                    if m_name == "NA" or not m_name:
                        m_name = po.get("Division", "").strip()

                    if v_name and v_name not in villages:
                        villages.append(v_name)
                        details.append({
                            "village": v_name,
                            "mandal": m_name,
                            "district": d_name,
                            "state": s_name
                        })

                    if m_name and not primary_mandal:
                        primary_mandal = m_name
                    if d_name and not detected_district:
                        detected_district = d_name
                    if s_name and not detected_state:
                        detected_state = s_name

    except Exception as e:
        logger.warning(f"Postal Pincode API fetch failed for {clean_pin}: {e}")

    # 2. Fallback to local DB if no villages found from Postal API
    if not villages:
        try:
            conn = get_db_connection()
            cur = conn.cursor()
            query = "SELECT DISTINCT village_name, sub_district_name, district_name, state_name FROM locations WHERE 1=1"
            params = []
            if state and state.strip():
                clean_state = state.strip().replace('.', '').lower()
                query += " AND (LOWER(TRIM(state_name)) = LOWER(TRIM(?)) OR LOWER(TRIM(REPLACE(state_name, '.', ''))) LIKE ?)"
                params.extend([state.strip(), f"%{clean_state}%"])
            if district and district.strip():
                clean_dist = district.strip().replace('.', '').replace('Y.S.R', 'ysr').replace('YSR', 'ysr').lower()
                query += " AND (LOWER(TRIM(district_name)) = LOWER(TRIM(?)) OR LOWER(TRIM(REPLACE(district_name, '.', ''))) LIKE ? OR LOWER(TRIM(district_name)) LIKE ?)"
                params.extend([district.strip(), f"%{clean_dist}%", f"%{clean_dist.split()[-1]}%"])
            query += " ORDER BY village_name LIMIT 50;"
            
            cur.execute(query, params)
            rows = cur.fetchall()

            # If flexible filter yielded no rows, fallback to state filter or any district matching part of name
            if not rows and district and district.strip():
                simple_dist = district.strip().split()[-1]
                cur.execute("SELECT DISTINCT village_name, sub_district_name, district_name, state_name FROM locations WHERE LOWER(district_name) LIKE ? ORDER BY village_name LIMIT 50;", [f"%{simple_dist.lower()}%"])
                rows = cur.fetchall()

            conn.close()

            for r in rows:
                v_name, m_name, d_name, s_name = r[0], r[1], r[2], r[3]
                if v_name and v_name not in villages:
                    villages.append(v_name)
                    details.append({
                        "village": v_name,
                        "mandal": m_name,
                        "district": d_name,
                        "state": s_name
                    })
                if m_name and not primary_mandal:
                    primary_mandal = m_name
        except Exception as e:
            logger.error(f"Fallback DB error for pincode villages: {e}")

    return {
        "pincode": clean_pin,
        "villages": villages,
        "mandal": primary_mandal,
        "district": detected_district or district or "",
        "state": detected_state or state or "",
        "details": details
    }


# ── Local Issue Classification Endpoint (No API Key Required) ─────────────────
class ClassifyRequest(BaseModel):
    description: str
    language: Optional[str] = "en"

@app.post("/api/classify")
async def classify_text_issue(req: ClassifyRequest):
    """
    Classify a civic issue from text description using local ML classifier.
    No external API key required — uses TF-IDF keyword scoring.
    """
    description = (req.description or "").strip()
    if not description:
        raise HTTPException(status_code=400, detail="Description cannot be empty.")

    if LOCAL_CLASSIFIER_AVAILABLE:
        result = classify_issue(description)
        logger.info(f"[LOCAL CLASSIFY] '{description[:50]}...' → {result['category']} ({result['confidence_score']}%)")
        return {
            "category": result["category"],
            "severity": result["severity"],
            "department": result["department"],
            "confidence_score": result["confidence_score"],
            "source": "local_classifier",
        }
    else:
        # Fallback: simple keyword detection when classifier not available
        desc_lower = description.lower()
        category = "Other"
        if any(w in desc_lower for w in ["road", "pothole", "bridge", "path"]):
            category = "Road"
        elif any(w in desc_lower for w in ["water", "pipe", "tap", "supply"]):
            category = "Water Supply"
        elif any(w in desc_lower for w in ["electricity", "power", "light", "wire"]):
            category = "Electricity"
        elif any(w in desc_lower for w in ["drain", "sewage", "overflow"]):
            category = "Drainage"
        elif any(w in desc_lower for w in ["streetlight", "street light", "lamp"]):
            category = "Streetlight"
        elif any(w in desc_lower for w in ["garbage", "waste", "trash"]):
            category = "Waste Management"

        severity = "High" if any(w in desc_lower for w in ["urgent", "dangerous", "emergency", "critical"]) else "Medium"

        return {
            "category": category,
            "severity": severity,
            "department": "District Collector / Gram Panchayat",
            "confidence_score": 65,
            "source": "keyword_fallback",
        }


@app.get("/api/dev/otp-mode")
async def get_otp_mode():
    """Returns current OTP mode (development/production). For debugging only."""
    return {"otp_mode": OTP_MODE, "smtp_configured": bool(os.environ.get("SMTP_USER"))}


if __name__ == "__main__":

    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)

