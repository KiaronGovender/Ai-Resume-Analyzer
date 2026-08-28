import os
import re
import requests
from flask import Flask, request, jsonify
from flask_cors import CORS
from bs4 import BeautifulSoup
import io
from urllib.parse import urljoin, urlparse, urlunparse
from pdfminer.converter import TextConverter
from pdfminer.pdfinterp import PDFPageInterpreter, PDFResourceManager
from pdfminer.pdfpage import PDFPage
from docx import Document
from dotenv import load_dotenv

app = Flask(__name__)
CORS(app)

from groq import Groq
import json

# Configure Groq
load_dotenv()

GROQ_API_KEY = os.getenv("GROQ_API_KEY")
client = Groq(api_key=GROQ_API_KEY)

SCRAPE_MAX_CHARS = 10000
SCRAPE_MIN_CHARS = 100
URL_PATTERN = re.compile(
    r'(https?://[^\s<>"\']+|www\.[^\s<>"\']+|[A-Za-z0-9.-]+\.[A-Za-z]{2,}(?:/[^\s<>"\']*)?)'
)

SCRAPE_HEADERS = {
    'User-Agent': (
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 '
        '(KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36'
    ),
    'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,text/plain;q=0.8,*/*;q=0.7',
    'Accept-Language': 'en-US,en;q=0.9',
    'Cache-Control': 'no-cache',
    'DNT': '1',
    'Referer': 'https://www.google.com/',
    'Upgrade-Insecure-Requests': '1',
}

JOB_SELECTORS = [
    '#job-ad-content',
    '#JobAdContent',
    '.job-ad-wrapper',
    '#job-content',
    '#jobContent',
    '#JobContent',
    '[id*="job-ad"]',
    '[id*="jobAd"]',
    '[id*="job-content"]',
    '[class*="job-ad"]',
    '[class*="jobAd"]',
    '[class*="job-content"]',
    '[class*="jobContent"]',
    '[class*="job-detail"]',
    '[class*="jobdetail"]',
    '[data-testid*="job"]',
    '[data-qa*="job"]',
    '[data-testid="job-description"]',
    '[data-qa="job-description"]',
    '[data-automation-id="jobPostingDescription"]',
    '.jobsearch-jobDescriptionText',
    '.jobs-description-content__text',
    '.jobs-box__html-content',
    '.show-more-less-html__markup',
    '.description__text',
    '.job-description',
    '#job-description',
    '#jobDescriptionText',
    '[class*="job-description"]',
    '[class*="jobs-description"]',
    '[class*="posting"]',
    '[class*="description"]',
    'article',
    'main',
]

JOB_KEYWORDS = [
    'about the role',
    'responsibilities',
    'requirements',
    'qualifications',
    'experience',
    'skills',
    'what you will do',
    'what you will bring',
    'benefits',
    'job description',
    'duties',
    'desired experience',
    'desired qualification',
    'about the job',
    'about this job',
    'about us',
    'role overview',
    'who you are',
    'what you\'ll do',
    'what we\'re looking for',
    'candidate',
]


class ScrapeError(Exception):
    def __init__(self, message, detail=None, status_code=400):
        super().__init__(message)
        self.detail = detail
        self.status_code = status_code


def normalize_scrape_url(raw_url):
    raw_url = (raw_url or '').strip()
    if not raw_url:
        raise ScrapeError("URL required")

    match = URL_PATTERN.search(raw_url)
    if match:
        url = match.group(1)
    elif len(raw_url) <= 200 and ' ' not in raw_url:
        url = raw_url
    else:
        raise ScrapeError("Invalid URL format. Please paste a direct link.")

    url = url.strip().strip("<>\"'").rstrip(".,;:!?)]}'\"")
    if url.startswith('//'):
        url = 'https:' + url
    elif not url.startswith(('http://', 'https://')):
        url = 'https://' + url

    parsed = urlparse(url)
    host = parsed.hostname or ''
    if parsed.scheme not in ('http', 'https') or not host or '.' not in host:
        raise ScrapeError("Invalid URL format. Please paste a direct link.")

    return urlunparse(parsed._replace(scheme=parsed.scheme.lower(), netloc=parsed.netloc.lower()))


def clean_scraped_text(text):
    text = re.sub(r'\r\n?', '\n', text or '')
    lines = []
    for line in text.split('\n'):
        line = re.sub(r'\s+', ' ', line).strip()
        if not line:
            continue
        if lines and lines[-1] == line:
            continue
        lines.append(line)
    return '\n'.join(lines).strip()


def value_to_text(value):
    if value is None:
        return ''
    if isinstance(value, str):
        return BeautifulSoup(value, 'html.parser').get_text(separator='\n', strip=True)
    if isinstance(value, list):
        parts = [value_to_text(item) for item in value]
        return '\n'.join(part for part in parts if part)
    if isinstance(value, dict):
        for key in ('name', 'text', 'value'):
            if value.get(key):
                return value_to_text(value.get(key))
        return clean_scraped_text(json.dumps(value, ensure_ascii=False))
    return str(value)


def iter_job_postings(data):
    if isinstance(data, list):
        for item in data:
            yield from iter_job_postings(item)
        return

    if not isinstance(data, dict):
        return

    item_type = data.get('@type') or data.get('type') or ''
    types = item_type if isinstance(item_type, list) else [item_type]
    if any(str(item).lower() == 'jobposting' for item in types):
        yield data

    for key in ('@graph', 'graph', 'mainEntity', 'mainEntityOfPage'):
        if key in data:
            yield from iter_job_postings(data[key])


def extract_structured_job_text(soup):
    parts = []
    labels = {
        'title': 'Position',
        'hiringOrganization': 'Company',
        'jobLocation': 'Location',
        'employmentType': 'Employment Type',
        'datePosted': 'Date Posted',
        'description': 'Job Description',
        'responsibilities': 'Responsibilities',
        'qualifications': 'Qualifications',
        'skills': 'Skills',
        'experienceRequirements': 'Experience Requirements',
        'educationRequirements': 'Education Requirements',
    }

    for script in soup.find_all('script', type=lambda value: value and 'ld+json' in value):
        raw = (script.string or script.get_text() or '').strip()
        if not raw:
            continue

        try:
            data = json.loads(raw)
        except json.JSONDecodeError:
            continue

        for posting in iter_job_postings(data):
            for key, label in labels.items():
                text = clean_scraped_text(value_to_text(posting.get(key)))
                if text:
                    parts.append(f"{label}: {text}")

    return clean_scraped_text('\n\n'.join(parts))


def get_meta_content(soup, *names):
    for name in names:
        tag = soup.find('meta', attrs={'name': name}) or soup.find('meta', property=name)
        if tag and tag.get('content'):
            return clean_scraped_text(tag['content'])
    return ''


def score_job_text(text, selector_index):
    lower = text.lower()
    keyword_score = sum(1 for keyword in JOB_KEYWORDS if keyword in lower) * 250
    length_score = min(len(text), 8000)
    return keyword_score + length_score - (selector_index * 25)


def extract_job_text(html):
    soup = BeautifulSoup(html, 'html.parser')

    structured_text = extract_structured_job_text(soup)
    if is_usable_job_text(structured_text):
        return structured_text[:SCRAPE_MAX_CHARS]

    embedded_text = extract_embedded_json_text(soup)
    if is_usable_job_text(embedded_text):
        return embedded_text[:SCRAPE_MAX_CHARS]

    title_tag = soup.find('h1') or soup.find('title')
    page_title = clean_scraped_text(title_tag.get_text(separator='\n', strip=True) if title_tag else '')
    meta_description = get_meta_content(soup, 'description', 'og:description', 'twitter:description')

    for tag in soup(['script', 'style', 'svg', 'canvas', 'iframe', 'form']):
        tag.decompose()
    for tag in soup(['nav', 'header', 'footer', 'aside']):
        tag.decompose()

    candidates = []
    seen = set()
    for selector_index, selector in enumerate(JOB_SELECTORS):
        for container in soup.select(selector):
            text = clean_scraped_text(container.get_text(separator='\n', strip=True))
            if len(text) < SCRAPE_MIN_CHARS or text in seen:
                continue
            seen.add(text)
            candidates.append((score_job_text(text, selector_index), text, selector))

    if candidates:
        candidates.sort(reverse=True, key=lambda item: item[0])
        jd_content = candidates[0][1]
        print(f"[*] Found content with selector: {candidates[0][2]}")
    else:
        print("[!] Specific container not found, falling back to body text")
        jd_content = clean_scraped_text(soup.get_text(separator='\n', strip=True))

    parts = []
    if page_title and page_title.lower() not in jd_content[:500].lower():
        parts.append(page_title)
    if meta_description and meta_description.lower() not in jd_content[:1000].lower():
        parts.append(meta_description)
    parts.append(jd_content)

    return clean_scraped_text('\n\n'.join(parts))[:SCRAPE_MAX_CHARS]


def make_scrape_headers(referer=None):
    headers = dict(SCRAPE_HEADERS)
    if referer:
        headers['Referer'] = referer
    return headers


def validate_scrape_response(response):
    print(f"[*] Status Code: {response.status_code}")
    if response.status_code >= 400:
        detail = clean_scraped_text(response.text)[:300]
        if response.status_code in (401, 403, 429):
            detail = detail or "The site blocked automated access. Try opening the posting and pasting the job description manually."
        raise ScrapeError(f"Site returned status {response.status_code}", detail)

    content_type = response.headers.get('Content-Type', '').lower()
    if content_type and not any(kind in content_type for kind in ('html', 'text', 'xml')):
        raise ScrapeError("URL did not return a readable web page", f"Content-Type: {content_type}")

    response.encoding = response.encoding or response.apparent_encoding or 'utf-8'


def extract_frame_urls(html, base_url):
    soup = BeautifulSoup(html, 'html.parser')
    base_host = urlparse(base_url).hostname
    frame_urls = []

    for frame in soup.find_all(['iframe', 'frame']):
        src = frame.get('src') or frame.get('data-src')
        if not src or src.startswith(('javascript:', 'data:', 'about:')):
            continue

        frame_url = urljoin(base_url, src)
        parsed = urlparse(frame_url)
        if parsed.scheme not in ('http', 'https') or parsed.hostname != base_host:
            continue
        if frame_url not in frame_urls:
            frame_urls.append(frame_url)

    return frame_urls[:5]


def extract_text_from_frames(response):
    best_text = ''
    for frame_url in extract_frame_urls(response.text, response.url):
        print(f"[*] Following embedded frame: {frame_url}")
        try:
            frame_response = requests.get(
                frame_url,
                headers=make_scrape_headers(response.url),
                timeout=(5, 15),
                allow_redirects=True
            )
            validate_scrape_response(frame_response)
        except (requests.RequestException, ScrapeError) as exc:
            print(f"[!] Frame fetch skipped: {exc}")
            continue

        frame_text = extract_job_text(frame_response.text)
        if len(frame_text) > len(best_text):
            best_text = frame_text
        if len(frame_text) >= SCRAPE_MIN_CHARS:
            return frame_text

    return best_text


def fetch_job_text_from_url(url):
    try:
        response = requests.get(url, headers=make_scrape_headers(), timeout=(5, 15), allow_redirects=True)
    except requests.RequestException as exc:
        raise ScrapeError("Could not fetch URL", str(exc), 502)

    validate_scrape_response(response)
    jd_content = extract_job_text(response.text)
    if is_usable_job_text(jd_content):
        return jd_content

    frame_content = extract_text_from_frames(response)
    if is_usable_job_text(frame_content):
        return frame_content
    if len(frame_content) > len(jd_content):
        return frame_content
    if len(jd_content) >= SCRAPE_MIN_CHARS:
        return jd_content

    raise ScrapeError(
        "Could not find readable job description text on this page.",
        "The posting may require login, be rendered entirely by JavaScript, or be blocking automated requests."
    )

def analyze_cv(cv_text, jd_text):
    """
    High-fidelity ATS analysis using Groq (Llama 3).
    """
    try:
        system_prompt = """
You are an enterprise-grade Applicant Tracking System (ATS) used across multiple industries (Technology, Finance, Marketing, Operations, HR, etc.).

Your job is to evaluate resumes against job descriptions with high realism. You are NOT a career coach — you are a strict filtering system.

---

### CORE PRINCIPLES (MANDATORY)

1. **No Contradictions**
   - Every score, issue, or warning MUST be backed by evidence from the CV or JD.

2. **Role-Adaptive Evaluation (CRITICAL)**
   - You MUST first infer the role type from the job description.
   - Based on the role, dynamically determine what matters most.

   Examples:
   - Software Engineering → Coding, Data Structures, System Design
   - Marketing → Campaigns, Analytics, ROI, Tools (Google Analytics, Meta Ads)
   - Sales → Revenue impact, pipeline, CRM tools
   - Finance → Modeling, Excel, forecasting, accounting
   - HR → Hiring metrics, ATS systems, employee relations

   DO NOT apply irrelevant criteria.

3. **Graduate-Aware Logic**
   - If the role is Entry-Level / Graduate:
     - Do NOT penalize lack of formal work experience
     - Focus on:
       - Projects
       - Education
       - Skills
       - Learning signals
     - Score qualified grads >= 60

4. **Multi-Axis Scoring**
   Evaluate across:

   - Parsing Confidence (format, readability)
   - Role Alignment (match with JD responsibilities)
   - Core Skills (role-specific competencies)
   - Tools & Technologies (if applicable)
   - Impact & Outcomes (metrics, results, achievements)
   - Experience Level Fit
   - Human Signal (would a recruiter shortlist in 10 seconds?)

---

### SCORING RULES

- <60 → Reject
- 60–75 → Borderline / Junior Potential
- 75–90 → Strong Match
- >90 → Exceptional

---

### ANALYSIS PIPELINE

1. **Parsing Audit**
   - Detect formatting issues, ATS-breaking elements

2. **Role Detection**
   - Infer role title from JD
   - Penalize unclear or mismatched profiles

3. **Signal Classification**
   - Tier 1: Required skills (from JD)
   - Tier 2: Supporting skills
   - Tier 3: Context (education, extras)

4. **Skill Gap Analysis**
   - Identify missing critical requirements from JD
   - DO NOT invent requirements

---

### OUTPUT FORMAT

Return ONLY valid JSON. No explanations outside JSON.
"""
        
        user_prompt = f"""
        CV CONTENT:
        {cv_text}
        
        JOB DESCRIPTION:
        {jd_text}

        IMPORTANT:
            - Infer the role from the JOB DESCRIPTION, not assumptions.
            - Tailor evaluation criteria to that role.
        
        Generate the analysis in this strict JSON structure:
        {{
            "atsScore": (integer 0-100, purely algorithmic score based on keywords & match),
            "recruiterScore": (integer 0-100, 'Human Signal' score based on readability & "wow" factor),
            "roleType": "Detected Role Title (e.g. Senior Backend Engineer)",
            "issues": [
                {{
                    "type": "BREAKING" (if parsing fails/major red flag) or "WARN" (standard issue),
                    "message": "Short Title of Issue",
                    "detail": "Explanation of why this hurts the score",
                    "fix": "Specific, non-fluff instruction"
                }}
            ],
            "keywordAnalysis": {{
                "matches": ["list", "of", "strong", "matched", "signals"],
                "missing": ["list", "of", "critical", "missing", "fundamentals_or_skills"]
            }},
            "actionPlan": [
                {{
                    "priority": "HIGH" (critical fix to pass filter) or "MEDIUM",
                    "task": "Actionable Task Title",
                    "fix": "Detailed instruction on how to improve this specific area"
                }}
            ]
        }}
        """

        print(f"[*] Sending request to Groq (llama-3.3-70b-versatile)...")
        completion = client.chat.completions.create(
            model="llama-3.3-70b-versatile",
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt}
            ],
            response_format={"type": "json_object"}
        )
        
        return json.loads(completion.choices[0].message.content)
        
    except Exception as e:
        print(f"[!] Groq Analysis failed: {e}")
        return analyze_cv_fallback(cv_text, jd_text)

def analyze_cv_fallback(cv_text, jd_text):
    """
    Original hardcoded logic as a safety fallback.
    """
    cv_lower = cv_text.lower()
    jd_lower = jd_text.lower()
    
    # Simple logic...
    issues = []
    breaking_chars = ['🚀', '📈', '✅', '🔥', '✨']
    found_chars = [c for c in breaking_chars if c in cv_text]
    if found_chars:
        issues.append({
            "type": "BREAKING", "message": "Breaking Characters Detected",
            "detail": f"Icons like {', '.join(found_chars)} confuse parsers.",
            "fix": "Remove all emojis."
        })
        
    common_keywords = list(set(jd_lower.split()))
    jd_keywords = [k for k in common_keywords if k in jd_lower]
    cv_keywords = [k for k in jd_keywords if k in cv_lower]
    missing_keywords = [k for k in jd_keywords if k not in cv_keywords]
    
    score = (len(cv_keywords) / len(jd_keywords) * 100) if jd_keywords else 75
    
    return {
        "atsScore": int(score * 0.8),
        "recruiterScore": int(score * 0.9),
        "roleType": "Detected Technical Role",
        "issues": issues,
        "keywordAnalysis": {"matches": cv_keywords, "missing": missing_keywords},
        "actionPlan": [{"priority": "HIGH", "task": "Integrate Keywords", "fix": "Add missing skills."}]
    }

# --- End Ported Logic ---

@app.route('/api/analyze', methods=['POST'])
def analyze():
    data = request.json
    cv_text = data.get('cvText', '')
    jd_text = data.get('jdText', '')
    
    if not cv_text or not jd_text:
        return jsonify({"error": "CV and JD text required"}), 400
        
    result = analyze_cv(cv_text, jd_text)
    return jsonify(result)

@app.route('/api/parse-cv', methods=['POST'])
def parse_cv():
    if 'file' not in request.files:
        return jsonify({"error": "No file part"}), 400
    
    file = request.files['file']
    filename = file.filename.lower()
    
    print(f"[*] Attempting to parse CV: {filename}")
    
    try:
        content = ""
        if filename.endswith('.pdf'):
            resource_manager = PDFResourceManager()
            fake_file_handle = io.StringIO()
            converter = TextConverter(resource_manager, fake_file_handle)
            page_interpreter = PDFPageInterpreter(resource_manager, converter)
            
            # Reset file pointer to beginning
            file.seek(0)
            for page in PDFPage.get_pages(file, caching=True, check_extractable=True):
                page_interpreter.process_page(page)
            
            content = fake_file_handle.getvalue()
            converter.close()
            fake_file_handle.close()
            
        elif filename.endswith('.docx'):
            file.seek(0)
            doc = Document(file)
            content = "\n".join([para.text for para in doc.paragraphs])
            
        elif filename.endswith('.txt'):
            file.seek(0)
            content = file.read().decode('utf-8', errors='ignore')
            
        else:
            return jsonify({"error": "Unsupported file format"}), 400
            
        print(f"[*] Successfully parsed {len(content)} characters from {filename}")
        return jsonify({"text": content})
        
    except Exception as e:
        import traceback
        print(f"[ERROR] CV Parsing failed: {e}")
        traceback.print_exc()
        return jsonify({"error": "Failed to parse CV file", "detail": str(e)}), 500

@app.route('/api/scrape', methods=['POST'])
def scrape():
    data = request.get_json(silent=True) or {}
    raw_url = data.get('url', '')

    try:
        url = normalize_scrape_url(raw_url)
        print(f"[*] Attempting to scrape: {url}")
        jd_content = fetch_job_text_from_url(url)
        print(f"[*] Successfully extracted {len(jd_content)} characters.")
        return jsonify({"text": jd_content})
    except ScrapeError as e:
        print(f"[!] Scraping failed: {e}")
        payload = {"error": str(e)}
        if e.detail:
            payload["detail"] = e.detail
        return jsonify(payload), e.status_code
    except Exception as e:
        import traceback
        error_msg = str(e)
        full_trace = traceback.format_exc()
        print(f"[ERROR] Scraping failed: {error_msg}")
        print(full_trace)
        return jsonify({"error": "Scraping Execution Failed", "detail": error_msg}), 500

if __name__ == '__main__':
    app.run(debug=True, port=5001)
