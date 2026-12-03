# lettertogaza.com — memorial web app

Responsive React frontend + Django API. Names are rendered as floating parchment bubbles. Hover/focus reveals age, DOB and an external name-reference lookup. Name etymology is deliberately presented as unverified unless editorially curated; Ancestry does not appear to offer a documented public API for name meanings, so the project links to a search rather than scraping it.

## Run locally
Terminal 1:
```bash
cd backend
python -m venv .venv
# Windows: .venv\\Scripts\\activate | macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
python manage.py runserver
```
Terminal 2:
```bash
cd frontend
npm install
npm run dev
```
Open the Vite URL, usually http://localhost:5173. Vite proxies `/api` to Django at port 8000.

## Data & limitations
- Source: Tech for Palestine `https://data.techforpalestine.org/api/v3/killed-in-gaza.min.json`
- Django normalizes the v3 array-of-arrays schema and caches the response for 30 minutes.
- The source is incomplete and does not represent the full human toll. Please retain the caveat in the UI.
- The full dataset is large; the UI renders an initial 1,800 names and allows revealing all filtered results. For production, use backend pagination/search instead of loading/rendering the full set.
- Name meanings: there is no confirmed public Ancestry name-meaning API. Do not scrape Ancestry. Wikidata descriptions are only contextual and are not treated as name etymology. Add manually reviewed explanations with source citations in `CURATED_MEANINGS` in `backend/tribute/views.py`.

## Production checklist
- Use environment variables for secret key, DEBUG, host/CORS settings.
- Restrict CORS to the deployed origin.
- Replace development server with Gunicorn/Uvicorn behind HTTPS.
- Add persistent cache, rate limits, logging and pagination.
- Review source attribution, accessibility, and ethical handling of the names before launch.
