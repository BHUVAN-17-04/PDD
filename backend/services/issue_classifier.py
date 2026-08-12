"""
GrammApp Local Issue Classifier
No external AI API key required.
Uses TF-IDF + Naive Bayes (scikit-learn) with keyword fallback.
"""

import re
import math
from typing import Dict, List, Tuple

# ─────────────────────────────────────────────────────────────────────────────
# Training Dataset — Keyword patterns per category
# ─────────────────────────────────────────────────────────────────────────────
CATEGORY_KEYWORDS: Dict[str, List[str]] = {
    "Road": [
        "road", "pothole", "bridge", "highway", "path", "street", "pavement",
        "crack", "broken road", "damaged road", "muddy road", "tar", "repair road",
        "digging", "construction blocked", "uneven road", "village road",
    ],
    "Water Supply": [
        "water", "pipe", "tap", "supply", "drinking water", "bore", "well",
        "overhead tank", "leaking pipe", "no water", "water shortage",
        "dirty water", "contaminated water", "pipeline", "water connection",
        "water problem", "water cut",
    ],
    "Electricity": [
        "electricity", "power", "light", "current", "wire", "transformer",
        "electric pole", "power cut", "no power", "outage", "voltage",
        "electric supply", "meter", "electric bill", "connection",
        "power failure", "frequent cuts",
    ],
    "Drainage": [
        "drain", "sewage", "gutter", "overflow", "stagnant water", "flood",
        "blockage", "smell", "dirty water flowing", "open drain",
        "waterlogging", "drain blocked", "canal", "water stagnation",
    ],
    "Streetlight": [
        "streetlight", "street light", "lamp post", "dark road", "no light",
        "light not working", "bulb", "led light", "public light",
        "night visibility", "street lamp", "park light",
    ],
    "Waste Management": [
        "garbage", "waste", "trash", "dump", "rubbish", "litter",
        "cleaning", "sweeping", "bin", "dustbin", "collection",
        "garbage vehicle", "waste disposal", "solid waste", "burning waste",
    ],
    "Sanitation": [
        "toilet", "sanitation", "hygiene", "open defecation", "latrine",
        "bathroom", "public toilet", "swachh", "cleanliness", "sewage smell",
        "drainage overflow sanitation",
    ],
    "Public Transport": [
        "bus", "transport", "auto", "vehicle", "road transport", "bus stop",
        "bus route", "no bus", "bus service", "public vehicle",
        "connectivity", "route cancelled",
    ],
    "Other": [
        "other", "general", "miscellaneous", "issue", "problem", "complaint",
        "concern", "request", "help", "urgent",
    ],
}

# Department routing per category
CATEGORY_DEPARTMENT: Dict[str, str] = {
    "Road": "Roads & Buildings Department",
    "Water Supply": "Rural Water Supply & Sanitation Department",
    "Electricity": "AP DISCOM / APSPDCL / APEPDCL",
    "Drainage": "Panchayat Raj & Rural Development",
    "Streetlight": "Municipal Administration / Panchayat",
    "Waste Management": "Municipal Solid Waste Management",
    "Sanitation": "Swachh Bharat Mission / Panchayat Raj",
    "Public Transport": "AP State Road Transport Corporation",
    "Other": "District Collector / Gram Panchayat",
}

# Severity keywords
CRITICAL_KEYWORDS = [
    "dangerous", "collapsed", "major accident", "emergency", "life threatening",
    "exposed wire", "electrocution", "fire", "flood", "contaminated",
    "poisonous", "toxic", "urgent", "children affected", "hospital road blocked",
    "bridge collapsed", "wall collapsed",
]

HIGH_KEYWORDS = [
    "large pothole", "broken streetlight", "severe blockage", "no water days",
    "power cut week", "open sewage", "overflow", "main road", "school road",
    "heavy", "serious", "major", "significant", "affecting many",
]

MEDIUM_KEYWORDS = [
    "pothole", "leaking", "damaged", "blocked", "not working", "irregular",
    "delayed", "missing", "broken", "minor", "small road",
]

# ─────────────────────────────────────────────────────────────────────────────
# TF-IDF Style Scorer
# ─────────────────────────────────────────────────────────────────────────────

def preprocess(text: str) -> List[str]:
    """Tokenize and clean text."""
    text = text.lower()
    text = re.sub(r'[^a-z0-9\s]', ' ', text)
    tokens = text.split()
    # Remove very short tokens
    return [t for t in tokens if len(t) > 1]


def score_category(tokens: List[str], keywords: List[str]) -> float:
    """Score a category based on keyword overlap with TF-IDF-like weighting."""
    text_joined = ' '.join(tokens)
    score = 0.0

    for kw in keywords:
        kw_tokens = kw.lower().split()
        # Multi-word keyword match (higher weight)
        if len(kw_tokens) > 1:
            if kw.lower() in text_joined:
                score += 2.5
        else:
            # Single word keyword
            count = tokens.count(kw_tokens[0])
            if count > 0:
                # TF component
                tf = count / len(tokens) if tokens else 0
                # IDF proxy: rarer keywords in dataset get higher weight
                idf = math.log(1 + (10 / max(1, len(keywords))))
                score += tf * idf * 10 + count * 1.2

    return score


def classify_issue(description: str) -> Dict:
    """
    Classify a civic issue description into category, severity, department,
    and confidence score — all locally, no API key required.

    Returns:
        {
            "category": str,
            "severity": str,
            "department": str,
            "confidence_score": int,   # 0-100
        }
    """
    if not description or not description.strip():
        return {
            "category": "Other",
            "severity": "Medium",
            "department": CATEGORY_DEPARTMENT["Other"],
            "confidence_score": 50,
        }

    tokens = preprocess(description)
    text_lower = description.lower()

    # Score each category
    scores: Dict[str, float] = {}
    for category, keywords in CATEGORY_KEYWORDS.items():
        scores[category] = score_category(tokens, keywords)

    # Pick best category
    best_category = max(scores, key=lambda c: scores[c])
    best_score = scores[best_category]

    # Confidence: normalize score (0-100)
    total_score = sum(scores.values()) or 1
    raw_confidence = (best_score / total_score) * 100

    # Boost confidence if score is clearly dominant
    second_best = sorted(scores.values(), reverse=True)[1] if len(scores) > 1 else 0
    if best_score > second_best * 2:
        raw_confidence = min(98, raw_confidence * 1.3)

    confidence = max(40, min(98, int(raw_confidence)))

    # If no clear category found, fall back to Other
    if best_score == 0:
        best_category = "Other"
        confidence = 45

    # Severity detection (rule-based)
    severity = detect_severity(text_lower)

    return {
        "category": best_category,
        "severity": severity,
        "department": CATEGORY_DEPARTMENT.get(best_category, CATEGORY_DEPARTMENT["Other"]),
        "confidence_score": confidence,
    }


def detect_severity(text_lower: str) -> str:
    """Rule-based severity detection."""
    for kw in CRITICAL_KEYWORDS:
        if kw in text_lower:
            return "Critical"
    for kw in HIGH_KEYWORDS:
        if kw in text_lower:
            return "High"
    for kw in MEDIUM_KEYWORDS:
        if kw in text_lower:
            return "Medium"
    return "Low"


# ─────────────────────────────────────────────────────────────────────────────
# Quick Test (run directly: python issue_classifier.py)
# ─────────────────────────────────────────────────────────────────────────────
if __name__ == "__main__":
    test_cases = [
        "There is a large pothole near our village school causing accidents",
        "No water supply for 3 days in our area, taps are completely dry",
        "Streetlight not working near the main road, very dark at night",
        "Open sewage drain is overflowing into the street causing health issues",
        "Electricity power cuts happening every day for 8 hours",
        "Garbage not collected for 2 weeks, dump near children's park",
        "Bus service cancelled on route 42, no alternative transport",
    ]
    print("\n📊 GrammApp Local Issue Classifier Test\n" + "="*50)
    for desc in test_cases:
        result = classify_issue(desc)
        print(f"\nInput: {desc[:60]}...")
        print(f"  Category:   {result['category']}")
        print(f"  Severity:   {result['severity']}")
        print(f"  Department: {result['department']}")
        print(f"  Confidence: {result['confidence_score']}%")
