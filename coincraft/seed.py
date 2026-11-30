"""Idempotent first-run database seeder for CoinCraft."""

from __future__ import annotations

from datetime import date, timedelta

from extensions import db
from models import BudgetPlan, EmiAlarm, Quote, UserProfile

CURATED_QUOTES = [
    {
        "text_en": "Do not save what is left after spending; instead spend what is left after saving.",
        "text_hi": "खर्च करने के बाद जो बचे उसे मत बचाइए; बल्कि बचत करने के बाद जो बचे, उसे खर्च कीजिए।",
        "author_en": "Warren Buffett",
        "author_hi": "वॉरेन बफ़ेट",
        "category": "saving",
    },
    {
        "text_en": "Small, consistent monthly SIPs quietly turn ordinary salaries into extraordinary freedom.",
        "text_hi": "हर महीने की छोटी और नियमित एसआईपी (SIP) चुपचाप सामान्य वेतन को असाधारण आर्थिक आज़ादी में बदल देती है।",
        "author_en": "CoinCraft Wealth Note",
        "author_hi": "कॉइनक्राफ्ट धन सूत्र",
        "category": "compounding",
    },
    {
        "text_en": "An emergency fund turns a sudden crisis into a manageable inconvenience.",
        "text_hi": "आपातकालीन फंड किसी अचानक आए संकट को एक संभाली जा सकने वाली असुविधा में बदल देता है।",
        "author_en": "CoinCraft Wealth Note",
        "author_hi": "कॉइनक्राफ्ट धन सूत्र",
        "category": "resilience",
    },
    {
        "text_en": "Beware of little expenses; a small leak will sink a great ship.",
        "text_hi": "छोटे-छोटे खर्चों से सावधान रहें; एक छोटा सा रिसाव भी बड़े जहाज़ को डुबो सकता है।",
        "author_en": "Benjamin Franklin",
        "author_hi": "बेंजामिन फ्रैंकलिन",
        "category": "discipline",
    },
    {
        "text_en": "Compound interest is the eighth wonder of the world. He who understands it, earns it; he who doesn't, pays it.",
        "text_hi": "चक्रवृद्धि ब्याज दुनिया का आठवाँ अजूबा है। जो इसे समझता है वह कमाता है; जो नहीं समझता वह इसे चुकाता है।",
        "author_en": "Attributed to Albert Einstein",
        "author_hi": "अल्बर्ट आइंस्टीन के नाम से प्रसिद्ध",
        "category": "compounding",
    },
    {
        "text_en": "Every rupee you pay in avoidable credit card interest is a rupee stolen from your future self.",
        "text_hi": "क्रेडिट कार्ड के टाले जा सकने वाले ब्याज में चुकाया गया हर रुपया आपके भविष्य से चुराया गया रुपया है।",
        "author_en": "CoinCraft Credit Guide",
        "author_hi": "कॉइनक्राफ्ट क्रेडिट गाइड",
        "category": "credit",
    },
    {
        "text_en": "Wealth is built not by how much you earn in a good month, but by how calmly you budget every month.",
        "text_hi": "संपत्ति किसी एक अच्छे महीने की कमाई से नहीं, बल्कि हर महीने शांति से बनाए गए अनुशासित बजट से बनती है।",
        "author_en": "CoinCraft Wealth Note",
        "author_hi": "कॉइनक्राफ्ट धन सूत्र",
        "category": "budgeting",
    },
    {
        "text_en": "Before buying anything impulsive, wait 48 hours—most wants fade faster than the bill arrives.",
        "text_hi": "बिना सोचे-समझे कुछ भी खरीदने से पहले 48 घंटे रुकें—ज़्यादातर इच्छाएँ बिल आने से पहले ही शांत हो जाती हैं।",
        "author_en": "CoinCraft Smart Habits",
        "author_hi": "कॉइनक्राफ्ट स्मार्ट आदतें",
        "category": "discipline",
    },
    {
        "text_en": "A high CIBIL score is quiet leverage—it lowers your loan EMIs years before you even apply.",
        "text_hi": "अच्छा सिबिल (CIBIL) स्कोर एक शांत ताक़त है—यह आवेदन करने से सालों पहले ही आपकी ईएमआई का बोझ कम कर देता है।",
        "author_en": "CoinCraft Credit Guide",
        "author_hi": "कॉइनक्राफ्ट क्रेडिट गाइड",
        "category": "credit",
    },
    {
        "text_en": "Paying only the 'Minimum Amount Due' is not relief; it is a high-interest subscription to debt.",
        "text_hi": "'न्यूनतम देय राशि' (Minimum Due) चुकाना राहत नहीं है; यह महँगे ब्याज़ वाले क़र्ज़ की लंबी सदस्यता है।",
        "author_en": "CoinCraft Credit Guide",
        "author_hi": "कॉइनक्राफ्ट क्रेडिट गाइड",
        "category": "credit",
    },
    {
        "text_en": "True financial confidence comes from knowing where every rupee goes before the month begins.",
        "text_hi": "सच्चा आर्थिक आत्मविश्वास इस बात से आता है कि महीने की शुरुआत से पहले ही आपको पता हो कि आपका हर रुपया कहाँ जा रहा है।",
        "author_en": "John C. Maxwell (Adapted)",
        "author_hi": "जॉन सी. मैक्सवेल (रूपांतरित)",
        "category": "budgeting",
    },
    {
        "text_en": "Never enter your UPI PIN to receive money—security awareness protects years of patient saving.",
        "text_hi": "पैसे प्राप्त करने के लिए कभी भी अपना UPI पिन न डालें—डिजिटल सतर्कता आपकी वर्षों की बचत की रक्षा करती है।",
        "author_en": "CoinCraft Safety Lab",
        "author_hi": "कॉइनक्राफ्ट सुरक्षा लैब",
        "category": "safety",
    },
]


def seed_database() -> None:
    """Populate initial quotes, user profile, budget plan, and EMI alarms if empty."""
    if UserProfile.query.count() == 0:
        user = UserProfile(name="Aarav Sharma", preferred_language="en")
        db.session.add(user)
        db.session.flush()
    else:
        user = UserProfile.query.first()

    if Quote.query.count() == 0:
        db.session.add_all(Quote(**item) for item in CURATED_QUOTES)

    if BudgetPlan.query.count() == 0:
        sample_budget = BudgetPlan(
            user_id=user.id,
            plan_name="Monthly Salary Plan",
            monthly_income=60000.0,
            needs_amount=29000.0,
            wants_amount=16500.0,
            savings_amount=14500.0,
            mode="50-30-20",
            target_needs_pct=50.0,
            target_wants_pct=30.0,
            target_savings_pct=20.0,
        )
        db.session.add(sample_budget)

    if EmiAlarm.query.count() == 0:
        today = date.today()
        three_days_later = today + timedelta(days=3)
        fourteen_days_later = today + timedelta(days=14)

        alarms = [
            EmiAlarm(
                user_id=user.id,
                title="Education Loan EMI",
                lender_name="SBI Scholar Loan",
                emi_amount=8450.0,
                due_day=three_days_later.day,
                remaining_tenure_months=18,
                advance_alert_days=4,
                last_paid_period=None,
            ),
            EmiAlarm(
                user_id=user.id,
                title="Laptop No-Cost EMI",
                lender_name="HDFC Bank Card",
                emi_amount=4200.0,
                due_day=fourteen_days_later.day,
                remaining_tenure_months=5,
                advance_alert_days=3,
                last_paid_period=None,
            ),
        ]
        db.session.add_all(alarms)

    db.session.commit()
