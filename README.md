# RoleFit

RoleFit is an AI-powered platform that automatically tailors your resume to match specific job descriptions, generating ATS-optimized bullet points, matched skills, and customized LaTeX documents.

## 1. Backend Setup

### Install Dependencies
```bash
cd backend
npm install
```

### Run Server
```bash
npm run dev
# Server runs on port 5000 by default (or the port specified in .env)
```

## 2. Frontend Setup

### Install Dependencies
```bash
cd frontend
npm install
```

### Run Frontend
```bash
npm run dev
# App runs on http://localhost:3000
```

## 3. Environment Variables

Create `.env` files in both the frontend and backend directories. Key variables include:

**Backend `.env`**
```env
PORT=5000
DATABASE_URL=postgresql://user:password@localhost:5432/resume_app
OLLAMA_API_URL=http://localhost:11434
OLLAMA_MODEL=mistral
FRONTEND_URL=http://localhost:3000
JWT_SECRET=your_secret_here
```

**Frontend `.env`**
```env
NEXT_PUBLIC_API_URL=http://localhost:5000
```

## 4. Notes

* **Ollama Must Be Running:** Keep your local instance of Ollama running in the background. It must be accessible at your defined `OLLAMA_API_URL` (usually `http://localhost:11434`).
* **Model Used:** The platform relies heavily on the `mistral` model by default. Make sure to download it via `ollama run mistral` or `ollama pull mistral` before using the resume tailor functionalities.
