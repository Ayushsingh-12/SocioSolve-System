"""
SocioSolve System (S3) - Python AIML Engine
Team ID: GI2026030
Ayush Singh (2503601530045) & Hariom Jee Rai (2503601530059)

This module can be executed independently or via subprocess for NLP categorization
and smart matching of societal issues with universities and industries.
"""

import sys
import json

def analyze(title, description):
    text = f"{title} {description}".lower()
    
    categories = {
        "Water & Sanitation": ["water", "sewage", "drain", "leak", "pipe", "drinking", "contamination"],
        "Roads & Infrastructure": ["pothole", "road", "bridge", "traffic", "accident", "flyover"],
        "Environment & Pollution": ["garbage", "waste", "smog", "air", "smoke", "plastic", "toxic"],
        "Healthcare & Hygiene": ["hospital", "clinic", "medicine", "disease", "fever", "vaccine"],
        "Disaster & Emergency Alert": ["flood", "earthquake", "fire", "cyclone", "hazard", "rescue"]
    }
    
    best_cat = "Community & Social Welfare"
    best_score = 0
    for cat, kws in categories.items():
        score = sum(1 for kw in kws if kw in text)
        if score > best_score:
            best_score = score
            best_cat = cat
            
    urgency = 50
    if any(k in text for k in ["danger", "death", "critical", "toxic", "emergency", "flood", "fire"]):
        urgency += 35
    elif any(k in text for k in ["severe", "broken", "blackout", "risk"]):
        urgency += 20
        
    urgency = min(urgency, 98)
    
    return {
        "status": "success",
        "category": best_cat,
        "urgency_score": urgency,
        "recommendation": f"AI matched solver: Specialized {best_cat} Research Wing."
    }

if __name__ == "__main__":
    test_title = sys.argv[1] if len(sys.argv) > 1 else "Pipeline rupture leaking sewage into drinking water"
    test_desc = sys.argv[2] if len(sys.argv) > 2 else "Critical public health hazard"
    result = analyze(test_title, test_desc)
    print(json.dumps(result, indent=2))
