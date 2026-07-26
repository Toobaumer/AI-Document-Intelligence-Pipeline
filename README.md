# AI PDF Knowledge Pipeline

An AI document-intelligence pipeline that transforms raw PDFs into structured, AI-ready knowledge. It parses a PDF, cleans and converts the extracted text into Markdown, derives document metadata, and then uses Gemini 2.5 Flash to generate a summary, topic labels, and key points.

![Upload Interface](docs/screenshots/home.png)

This is the kind of preprocessing pipeline that sits in front of retrieval-augmented generation (RAG) systems, AI knowledge bases, and document-understanding products: raw document in, structured knowledge out.

The service layer is built with NestJS and TypeScript, but the point of the project is the AI pipeline design (extraction, cleaning, structuring, and LLM-based analysis), not the framework. A minimal HTML/CSS/JavaScript frontend is included so the whole pipeline can be tested from a browser, with no separate API client required.

---

## What it does

1. Accepts a PDF upload
2. Extracts raw text and page count
3. Cleans the text (removes duplicate whitespace, blank lines, control characters, and normalizes line breaks)
4. Converts the cleaned text into readable Markdown
5. Extracts document metadata (file name, page count, word count, file size)
6. Sends the cleaned Markdown to Gemini 2.5 Flash and requests a structured JSON response containing a summary, a list of topics, and five key points
7. Returns everything as one JSON object, rendered live in the browser

![Processing](docs/screenshots/processing.png)


---

## Project structure

```
ai-pdf-pipeline/
├── public/                       Frontend (served as static files)
│   ├── index.html
│   ├── styles.css
│   └── app.js
├── src/
│   ├── main.ts                   Application entry point
│   ├── app.module.ts              Root module (config, static files, AI module)
│   ├── config/
│   │   └── configuration.ts       Typed environment configuration
│   └── ai/
│       ├── ai.module.ts           Wires the controller and services together
│       ├── ai.controller.ts       POST /ai/upload
│       ├── ai.service.ts          Orchestrates the full pipeline
│       ├── dto/
│       │   └── upload-response.dto.ts
│       ├── gemini/
│       │   └── gemini.service.ts    Gemini API integration, isolated from the rest of the app
│       └── utils/
│           ├── pdf-parser.util.ts        Step 1 to 2: PDF to raw text
│           ├── text-cleaner.util.ts      Step 3: cleaning pipeline
│           ├── markdown-converter.util.ts  Step 4: text to Markdown
│           └── metadata-extractor.util.ts  Step 5: metadata extraction
├── .env.example
├── package.json
├── tsconfig.json
└── nest-cli.json
```

### What each file does

- `main.ts`: creates the application, enables CORS, applies a global validation pipe, and starts the server.
- `app.module.ts`: the root module. Loads environment variables, serves the `public` folder as static files, and imports the AI module.
- `config/configuration.ts`: converts raw environment variable strings into a typed config object used throughout the app.
- `ai/ai.controller.ts`: exposes `POST /ai/upload`. Validates that the upload is a non-empty PDF under the configured size limit, then delegates to the AI service.
- `ai/ai.service.ts`: the orchestrator. Runs each pipeline step in order (parse, clean, convert to Markdown, extract metadata, analyze with Gemini) and assembles the final response. Contains no PDF-specific or Gemini-specific logic itself.
- `ai/utils/pdf-parser.util.ts`: extracts raw text and page count from the uploaded file, and returns a clean error if the file cannot be parsed as a PDF.
- `ai/utils/text-cleaner.util.ts`: normalizes line breaks, strips control characters, and collapses duplicate whitespace and blank lines.
- `ai/utils/markdown-converter.util.ts`: converts cleaned plain text into Markdown, using simple heuristics for headings and bullet lists.
- `ai/utils/metadata-extractor.util.ts`: computes file name, page count, word count, and a human-readable file size.
- `ai/gemini/gemini.service.ts`: the only file that knows about Gemini. Builds the analysis prompt, calls the `gemini-2.5-flash` model with a JSON response format, and parses the structured result.
- `ai/dto/upload-response.dto.ts`: the TypeScript shapes for the metadata block, the AI analysis block, and the combined response.
- `public/index.html`, `styles.css`, `app.js`: the frontend. A file upload area, a live multi-stage processing indicator, and five result sections (metadata cards, Markdown output, AI summary, topic tags, key points).

---

## Setup

### 1. Install dependencies

```bash
npm install
```

### 2. Configure the Gemini API key

Copy the example environment file:

```bash
cp .env.example .env
```

`.env`:
```
PORT=3000
GEMINI_API_KEY=YOUR_API_KEY
GEMINI_MODEL=gemini-2.5-flash
MAX_FILE_SIZE_BYTES=10485760
```

A free Gemini API key can be created at https://aistudio.google.com/apikey

The app starts without a key, but the AI analysis step will return an error until `GEMINI_API_KEY` is set correctly.

### 3. Run the project

Development mode, with auto-restart on file changes:
```bash
npm run start:dev
```

Production build:
```bash
npm run build
npm run start:prod
```

### 4. Open the app

Go to `http://localhost:3000` in a browser.

### 5. Test it

1. Open `http://localhost:3000`
2. Upload any PDF, either by clicking the upload area or dragging a file onto it
3. Click "Upload and Analyze"
4. Watch the processing stages, then review the metadata cards, generated Markdown, AI summary, topic tags, and key points

The browser is the entire test surface. No API client is required.

---

## Request flow

```
Browser: PDF upload
   |
Frontend (public/app.js): POST /ai/upload, multipart/form-data
   |
AiController.uploadPdf(): validates file presence, type, and size
   |
AiService.processPdf():
   1-2. parsePdfBuffer(): raw text and page count
   3.   cleanExtractedText(): whitespace and artifact cleanup
   4.   convertTextToMarkdown(): readable Markdown
   5.   extractMetadata(): file name, pages, words, size
   6.   GeminiService.analyzeDocument(markdown):
          calls gemini-2.5-flash with a JSON response format,
          returns { summary, topics, keyPoints }
   |
JSON response: { metadata, markdown, summary, topics, keyPoints }
   |
Frontend renders the five result sections
```

---

## Error handling

The pipeline returns clear, meaningful HTTP errors instead of failing silently.

| Situation | Response |
|---|---|
| No file attached | 400 Bad Request |
| Empty file | 400 Bad Request |
| Non-PDF file or wrong mimetype | 400 Bad Request |
| File exceeds the configured size limit | 400 Bad Request |
| Corrupted or unparsable PDF | 400 Bad Request |
| PDF with no extractable text, for example a scanned image-only PDF | 400 Bad Request |
| Missing or invalid Gemini API key, or a Gemini API failure | 500 Internal Server Error |

This was verified with a real end-to-end run, including successful parsing, cleaning, Markdown conversion, and metadata extraction against an actual PDF file, and a confirmed request reaching the Gemini API.

---

## Why this project exists

Most public RAG and document-AI tutorials skip the ingestion step and assume clean text arrives out of nowhere. In practice, getting a PDF into a state an LLM can reason about well (clean text, sensible structure, useful metadata) is its own engineering problem. This project isolates that problem: parsing, cleaning, structuring, and handing off to an LLM for analysis, as a small, inspectable pipeline rather than a black box.
