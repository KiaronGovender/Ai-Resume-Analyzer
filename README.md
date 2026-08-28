# AI Resume Analyzer

An AI-powered resume analysis platform that evaluates a candidate's CV against a target job description and provides ATS-style scoring, recruiter-focused feedback, keyword analysis, and an actionable improvement plan.

The application combines a **React/Vite frontend** with a **Flask/Python backend** and uses an LLM to perform role-adaptive resume evaluation.

## Overview

The goal of the project is to simulate how an Applicant Tracking System and recruiter might evaluate a resume against a specific job description.

Users can:

1. Upload a resume.
2. Automatically extract its text.
3. Provide a job description manually or retrieve one from a URL.
4. Submit both documents for AI-powered analysis.
5. Receive ATS and recruiter scores.
6. See matched and missing keywords.
7. Identify resume issues and potential ATS problems.
8. Receive a prioritized action plan for improving the resume.

## Key Features

### Resume Parsing

The backend supports extracting text from:

* PDF
* DOCX
* TXT

PDF extraction is handled using `pdfminer.six`, while DOCX documents are processed using `python-docx`.

The extracted text is returned to the frontend and used as the input for the analysis pipeline.

### Job Description Extraction

Users can either paste a job description directly or provide a URL.

The backend contains a job-description extraction pipeline that:

* Normalizes job URLs
* Fetches public web pages
* Identifies structured `JobPosting` data
* Searches common job-description HTML selectors
* Extracts metadata and page content
* Handles embedded frames where applicable
* Cleans duplicated and unnecessary content
* Limits scraped content to a manageable size

The scraper also detects common failure cases such as blocked requests, invalid URLs, and pages that require authentication.

### AI Resume Analysis

The core analysis engine evaluates the resume against the supplied job description.

The analysis pipeline is designed to:

* Detect the target role
* Evaluate role alignment
* Identify required and supporting skills
* Compare resume content with job requirements
* Assess experience-level fit
* Evaluate measurable impact and outcomes
* Identify potential ATS formatting issues
* Evaluate the resume from a recruiter perspective

The AI is instructed to use different evaluation criteria depending on the detected role rather than applying the same scoring model to every profession.

For example, software engineering roles emphasize technical competencies, while other roles can be evaluated according to their own requirements.

### Dual Scoring

The system produces two separate scores:

**ATS Score**

Measures how well the resume matches the job description from an automated filtering perspective.

**Recruiter Score**

Evaluates the resume from a human-shortlisting perspective, including readability, clarity, relevance, and overall strength of the candidate's presentation.

### Keyword Analysis

The analysis identifies:

* Strong matched signals
* Missing critical skills or fundamentals
* Role-specific requirements

This helps users understand not only their overall score, but also *why* they may be a weak or strong match.

### Action Plan

The system generates prioritized recommendations containing:

* Priority
* Improvement task
* Specific instructions for fixing the issue

This turns the analysis into an actionable checklist rather than simply returning a score.

## Architecture

```text
                    ┌──────────────────────┐
                    │      React UI        │
                    │ React + Vite         │
                    │ Tailwind CSS         │
                    └──────────┬───────────┘
                               │
                         HTTP / REST
                               │
                               ▼
                    ┌──────────────────────┐
                    │    Flask Backend     │
                    │                      │
                    │ /api/analyze         │
                    │ /api/parse-cv        │
                    │ /api/scrape          │
                    └───────┬───────┬──────┘
                            │       │
              ┌─────────────┘       └──────────────┐
              ▼                                     ▼
     ┌─────────────────┐                   ┌─────────────────┐
     │ Document Parser │                   │ Job Scraper     │
     │                 │                   │                 │
     │ PDF             │                   │ Requests        │
     │ DOCX            │                   │ BeautifulSoup  │
     │ TXT             │                   │ JSON-LD         │
     └─────────────────┘                   └─────────────────┘
                            │
                            ▼
                    ┌──────────────────────┐
                    │    LLM Analysis      │
                    │                      │
                    │ Role Detection       │
                    │ ATS Evaluation       │
                    │ Recruiter Evaluation │
                    │ Keyword Analysis     │
                    │ Action Plan          │
                    └──────────────────────┘
```

## API

### `POST /api/analyze`

Analyzes a resume against a job description.

#### Request

```json
{
  "cvText": "Resume content...",
  "jdText": "Job description..."
}
```

#### Response

```json
{
  "atsScore": 85,
  "recruiterScore": 82,
  "roleType": "Junior Software Developer",
  "issues": [],
  "keywordAnalysis": {
    "matches": [
      "Python",
      "REST APIs",
      "Docker"
    ],
    "missing": [
      "Kubernetes"
    ]
  },
  "actionPlan": [
    {
      "priority": "HIGH",
      "task": "Improve technical keyword alignment",
      "fix": "Add relevant technologies..."
    }
  ]
}
```

### `POST /api/parse-cv`

Accepts a resume file and extracts its text.

Supported formats:

```text
.pdf
.docx
.txt
```

#### Request

Multipart form data:

```text
file=<resume>
```

#### Response

```json
{
  "text": "Extracted resume content..."
}
```

### `POST /api/scrape`

Retrieves a job description from a URL.

#### Request

```json
{
  "url": "https://example.com/job-posting"
}
```

#### Response

```json
{
  "text": "Extracted job description..."
}
```

## Tech Stack

### Frontend

* React 18
* JavaScript
* Vite
* Tailwind CSS
* Framer Motion
* Lucide React

### Backend

* Python
* Flask
* Flask-CORS
* Requests
* BeautifulSoup
* pdfminer.six
* python-docx

### AI

* Groq API
* Llama 3.3 70B Versatile

### Development

* npm
* Vite
* Python virtual environments
* REST APIs

The frontend dependencies and Vite configuration are defined in `package.json`, while the backend implementation is contained in `backend/app.py`.

## Project Structure

```text
Ai-Resume-Analyzer/
│
├── backend/
│   ├── app.py
│   └── requirements.txt
│
├── src/
│   └── App.jsx
│
├── dist/
│   ├── index.html
│   └── assets/
│
├── index.html
├── package.json
├── package-lock.json
├── tailwind.config.js
├── postcss.config.js
├── vite.config.js
└── run_backend.bat
```

## Getting Started

### Prerequisites

Install:

* Python 3.10+
* Node.js
* npm
* Git

You will also need a Groq API key for AI-powered analysis.

### Clone the repository

```bash
git clone https://github.com/KiaronGovender/Ai-Resume-Analyzer.git
cd Ai-Resume-Analyzer
```

## Backend Setup

Navigate to the backend:

```bash
cd backend
```

Create a virtual environment:

```bash
python -m venv venv
```

Activate it on Windows:

```powershell
venv\Scripts\activate
```

Install the backend dependencies:

```bash
pip install -r requirements.txt
```

### Environment Variables

Create a `.env` file inside the `backend` directory:

```env
GROQ_API_KEY=your_groq_api_key
```

The backend loads the API key from the environment before initializing the Groq client.

> **Dependency note:** The current `app.py` imports `groq` and `dotenv`, while the committed `requirements.txt` does not currently list those two packages. If a fresh environment fails during installation or startup, install them with `pip install groq python-dotenv` or add them to `requirements.txt`.

## Start the Backend

From the `backend` directory:

```bash
python app.py
```

The Flask server runs on:

```text
http://localhost:5001
```

The application exposes:

```text
POST /api/analyze
POST /api/parse-cv
POST /api/scrape
```

The frontend is configured to communicate with this backend on port `5001`.

## Start the Frontend

Open another terminal and navigate to the project root:

```bash
npm install
```

Start the Vite development server:

```bash
npm run dev
```

The frontend will be available at the local URL provided by Vite.

## Build for Production

Create a production build with:

```bash
npm run build
```

Preview the production build locally:

```bash
npm run preview
```

These scripts are defined in the project's `package.json`.

## Analysis Pipeline

The core workflow is:

```text
Resume Upload
      │
      ▼
Document Parsing
      │
      ▼
Extracted Resume Text
      │
      ├──────────────────┐
      │                  │
      ▼                  ▼
Job Description      Job URL
      │                  │
      │            Web Scraping
      │                  │
      └────────┬─────────┘
               ▼
       Job Description Text
               │
               ▼
        AI Analysis Engine
               │
        ┌──────┼───────┐
        ▼      ▼       ▼
      ATS   Recruiter  Role
     Score    Score   Detection
        │      │       │
        └──────┼───────┘
               ▼
       Keyword Analysis
               │
               ▼
        Action Plan
```

## AI Evaluation Design

The analysis prompt is designed around several principles:

### Evidence-Based Evaluation

Scores and recommendations should be supported by information present in the resume or job description.

### Role-Adaptive Evaluation

The system first determines the type of role before deciding what competencies matter.

### Graduate-Aware Evaluation

Entry-level candidates are evaluated differently from experienced professionals. Projects, education, skills, and learning signals receive greater importance for graduate-level roles.

### Multi-Axis Evaluation

The system evaluates:

* Parsing confidence
* Role alignment
* Core skills
* Technologies
* Impact and outcomes
* Experience-level fit
* Recruiter appeal

The scoring model categorizes results as:

```text
< 60       Reject
60 – 75    Borderline / Junior Potential
75 – 90    Strong Match
> 90       Exceptional
```

## Fallback Analysis

If the Groq-based analysis fails, the backend contains a fallback analysis implementation.

The fallback performs basic keyword matching between the resume and job description and returns the same general response structure, including:

* ATS score
* Recruiter score
* Detected role
* Issues
* Matched keywords
* Missing keywords
* Action plan

This provides a basic degradation path when the external AI service is unavailable.

## Security Considerations

The application uses an environment variable for the Groq API key rather than hardcoding the key into the frontend.

Do not commit `.env` files or API credentials to the repository.

The job-description scraper also validates URLs and limits the amount of content extracted from external pages.

## Current Limitations

The current implementation is primarily designed as a local development application.

Known limitations include:

* Frontend API URLs are currently configured for `localhost:5001`.
* AI analysis depends on the external Groq API.
* Some job websites may block automated scraping.
* JavaScript-heavy job websites may not expose their job description through normal HTTP requests.
* The current repository does not include a production deployment configuration.

## Future Improvements

Potential improvements include:

* Production deployment
* Configurable frontend/backend API URLs
* Persistent analysis history
* User accounts
* Resume version management
* Job application tracking
* More sophisticated semantic matching
* Automated resume rewriting
* Job recommendation based on resume fit
* Automated testing for the backend API
* Containerized deployment
* CI/CD pipeline

## Why I Built This

The project was built to explore the intersection of:

* AI-powered applications
* Natural language processing
* Resume parsing
* Applicant Tracking Systems
* REST API development
* Web scraping
* Full-stack development

It also provided an opportunity to investigate how an AI system could evaluate candidates differently depending on the requirements and seniority of the role.

## Author

**Kiaron Govender**

GitHub: [KiaronGovender](https://github.com/KiaronGovender)
