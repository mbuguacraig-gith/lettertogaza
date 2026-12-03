import json, hashlib
from urllib.parse import quote
import requests
from django.core.cache import cache
from django.http import JsonResponse
from django.views.decorators.http import require_GET

DATA_URL = 'https://data.techforpalestine.org/api/v3/killed-in-gaza.min.json'
# Add reviewed, source-cited name explanations here. Meanings vary by transliteration and spelling.
CURATED_MEANINGS = {}

@require_GET
def health(request):
    return JsonResponse({'ok': True})

@require_GET
def people(request):
    data = cache.get('gaza_people_v3')
    if data is None:
        try:
            response = requests.get(DATA_URL, timeout=45)
            response.raise_for_status()
            raw = response.json()
            # v3 is a compact array-of-arrays format: first row is the field list.
            if isinstance(raw, list) and raw and isinstance(raw[0], list):
                fields, rows = raw[0], raw[1:]
                data = [dict(zip(fields, row)) for row in rows]
            elif isinstance(raw, list) and raw and isinstance(raw[0], dict):
                data = raw
            else:
                return JsonResponse({'error': 'Unexpected dataset structure'}, status=502)
            cache.set('gaza_people_v3', data, 60 * 30)  # refresh every 30 min
        except (requests.RequestException, ValueError) as exc:
            return JsonResponse({'error': 'Dataset source unavailable', 'detail': str(exc)}, status=502)
    q = request.GET.get('q', '').strip().lower()
    if q:
        data = [p for p in data if q in str(p.get('en_name','')).lower() or q in str(p.get('name','')).lower()]
    # Normalize for the frontend and omit unrelated source fields.
    normalized = []
    for p in data:
        normalized.append({
            'id': str(p.get('id') or hashlib.md5(str(p).encode()).hexdigest()),
            'name': p.get('en_name') or p.get('name') or 'Unknown',
            'arabicName': p.get('name') or '',
            'dob': p.get('dob') or '',
            'age': p.get('age'),
            'sex': p.get('sex') or '',
        })
    return JsonResponse({'count': len(normalized), 'source': DATA_URL, 'people': normalized})

@require_GET
def name_meaning(request):
    name = request.GET.get('name', '').strip()
    if not name or len(name) > 80:
        return JsonResponse({'error': 'Provide a name (max 80 characters).'}, status=400)
    cache_key = 'meaning_' + hashlib.sha256(name.lower().encode()).hexdigest()
    cached = cache.get(cache_key)
    if cached is not None:
        return JsonResponse(cached)
    if name.lower() in CURATED_MEANINGS:
        result = {'name': name, 'meaning': CURATED_MEANINGS[name.lower()], 'source': 'Curated editorial entry', 'verified': True}
    else:
        # Wikidata is used as a public knowledge lookup, not as a definitive etymology.
        # If it does not return a trustworthy description, display source links instead.
        search_url = 'https://www.wikidata.org/w/api.php?action=wbsearchentities&search=' + quote(name) + '&language=en&format=json&type=item&limit=3'
        meaning = None
        try:
            r = requests.get(search_url, timeout=10, headers={'User-Agent':'LetterToGaza/1.0 (memorial project)'})
            r.raise_for_status()
            hits = r.json().get('search', [])
            # A short entity description may give context, but is not labeled as etymology.
            descriptions = [h.get('description') for h in hits if h.get('description')]
            if descriptions:
                meaning = descriptions[0]
        except requests.RequestException:
            pass
        result = {'name': name, 'meaning': meaning, 'source': 'Wikidata (context only)' if meaning else None,
                  'verified': False,
                  'links': {'ancestry': 'https://www.ancestry.com/search/categories/42/?name=' + quote(name),
                            'nameOrigin': 'https://www.behindthename.com/name/' + quote(name.lower())}}
    cache.set(cache_key, result, 60 * 60 * 24)
    return JsonResponse(result)
