# Backend setup

Python 3.10+ recommended.

```bash
python -m venv .venv
# Windows: .venv\Scripts\activate | macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
python manage.py runserver
```
API: `GET /api/people/`, optional `?q=search`; `GET /api/name-meaning/?name=...`; `GET /api/health/`.
For production: set a real secret key, DEBUG=False, specific ALLOWED_HOSTS and CORS origins, add a persistent cache, use HTTPS, and deploy behind a WSGI server.
