# CoinCraft (कॉइनक्राफ्ट) — Personal Financial Literacy & Smart Money Companion

CoinCraft is a full-stack bilingual (**English** & **हिन्दी**) personal finance web application designed for Indian students, young professionals, and households. It combines plain-language financial education with interactive `₹` INR simulators and a persistent EMI & interest alarm system.

## Tech Stack
- **Backend:** Python 3.12, Flask, Flask-SQLAlchemy, SQLite (`instance/coincraft.db`)
- **Frontend:** HTML5, Tailwind CSS, modular vanilla ES6 JavaScript, Chart.js
- **Localization:** Zero-reload bilingual switching via `static/locales/en.json` and `static/locales/hi.json`

## Key Features
1. **Welcome Hero & Daily Wisdom:** Executive welcome banner with a rotating bank of 12 bilingual money-saving quotes (`GET /api/quotes/random`).
2. **Smart Budget Simulator:** Allocate monthly income across Needs, Wants, and Savings (50-30-20 benchmark or custom target split), inspect live Chart.js visuals, and save/load plans in SQLite (`/api/budgets`).
3. **Interest Explorer & EMI Calculator:** Compare Simple vs. Compound Interest trajectories and calculate Loan EMIs with one-click **"Set EMI Alarm for This Loan"**.
4. **Digital Payment Safety Lab:** 5 golden UPI/OTP/QR rules plus an interactive 6-scenario **"Spot the Scam"** sandbox.
5. **Credit & Credit Card Knowledge Hub:** CIBIL (300–900) drivers, smart card habits, and an interactive **"Minimum Amount Due" Trap Simulator**.
6. **Smart EMI & Interest Alarm Reminder System:** Create, edit, delete, and mark EMIs paid (`/api/alarms`). On first launch, SQLite auto-seeds 2 realistic EMI alarms—one dynamically scheduled **3 days from today** so the proactive warning banner and header notification badge trigger immediately.

## Running Locally

```powershell
# 1. Navigate to the project folder
cd C:\Users\user\.gemini\antigravity\scratch\coincraft

# 2. Create and activate the virtual environment (if not already present)
python -m venv .venv
.\.venv\Scripts\Activate.ps1

# 3. Install dependencies
pip install -r requirements.txt

# 4. Run CoinCraft
python app.py
```

Then open **http://127.0.0.1:5050** in your browser.
