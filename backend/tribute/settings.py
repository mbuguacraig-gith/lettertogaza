from pathlib import Path
import os
import dj_database_url


BASE_DIR = Path(__file__).resolve().parent.parent
if os.environ.get("DATABASE_URL"):
    DATABASES = {
        "default": dj_database_url.config(
            default=os.environ.get("DATABASE_URL"),
            conn_max_age=600,
            ssl_require=True,
        )
    }
else:
    DATABASES = {
        "default": {
            "ENGINE": "django.db.backends.sqlite3",
            "NAME": BASE_DIR / "db.sqlite3",
        }
    }
SECRET_KEY = 'dev-only-change-me-before-deployment'
DEBUG = True
ALLOWED_HOSTS = ['localhost', '127.0.0.1', '*']
INSTALLED_APPS = ['django.contrib.contenttypes','django.contrib.staticfiles','corsheaders']
MIDDLEWARE = ['corsheaders.middleware.CorsMiddleware','django.middleware.common.CommonMiddleware']
ROOT_URLCONF = 'tribute.urls'
TEMPLATES = []
WSGI_APPLICATION = 'tribute.wsgi.application'
CORS_ALLOW_ALL_ORIGINS = True  # tighten this to your production domain
LANGUAGE_CODE = 'en-us'
TIME_ZONE = 'UTC'
USE_I18N = True
USE_TZ = True
STATIC_URL = 'static/'
DEFAULT_AUTO_FIELD = 'django.db.models.BigAutoField'
