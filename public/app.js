// ---------------------------------------------------------------------------
// AI PDF Ingestion Pipeline — frontend logic
//
// This file is intentionally framework-free (no React/Next.js) per the
// project requirements. It handles:
//   1. File selection / drag-and-drop
//   2. Uploading the PDF to POST /ai/upload
//   3. Showing a staged "processing" UI while the request is in flight
//   4. Rendering the 5 result sections once the response arrives
// ---------------------------------------------------------------------------

const PROCESSING_STAGES = [
  { key: 'upload', label: '📄 Uploading PDF...' },
  { key: 'parse', label: '📖 Parsing PDF...' },
  { key: 'markdown', label: '📝 Converting to Markdown...' },
  { key: 'metadata', label: '🏷 Extracting Metadata...' },
  { key: 'clean', label: '🧹 Cleaning Document...' },
  { key: 'gemini', label: '🤖 Asking Gemini AI...' },
  { key: 'done', label: '✅ AI Analysis Complete' },
];

const form = document.getElementById('upload-form');
const fileInput = document.getElementById('file-input');
const fileDrop = document.getElementById('file-drop');
const fileDropLabel = document.getElementById('file-drop-label');
const uploadBtn = document.getElementById('upload-btn');
const statusPanel = document.getElementById('status-panel');
const statusStepsList = document.getElementById('status-steps');
const messageBanner = document.getElementById('message-banner');
const resultsSection = document.getElementById('results');

let selectedFile = null;
let stageTimer = null;

// --- File selection & drag/drop -------------------------------------------

fileInput.addEventListener('change', () => {
  if (fileInput.files.length > 0) {
    setSelectedFile(fileInput.files[0]);
  }
});

['dragover', 'dragleave', 'drop'].forEach((eventName) => {
  fileDrop.addEventListener(eventName, (e) => e.preventDefault());
});

fileDrop.addEventListener('dragover', () => fileDrop.classList.add('dragover'));
fileDrop.addEventListener('dragleave', () => fileDrop.classList.remove('dragover'));
fileDrop.addEventListener('drop', (e) => {
  fileDrop.classList.remove('dragover');
  const file = e.dataTransfer.files[0];
  if (file) {
    setSelectedFile(file);
  }
});

function setSelectedFile(file) {
  selectedFile = file;
  fileDropLabel.textContent = `📎 ${file.name} (${(file.size / 1024).toFixed(1)} KB)`;
  uploadBtn.disabled = false;
}

// --- Form submit -------------------------------------------------------

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!selectedFile) return;

  resetUiForNewUpload();

  const formData = new FormData();
  formData.append('file', selectedFile);

  runStageAnimation();

  try {
    const response = await fetch('/ai/upload', {
      method: 'POST',
      body: formData,
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'The server returned an error.');
    }

    completeStages();
    showMessage('success', '✅ Document processed successfully!');
    renderResults(data);
  } catch (error) {
    stopStageAnimation();
    showMessage('error', `❌ ${error.message}`);
  } finally {
    uploadBtn.disabled = false;
  }
});

// --- Staged processing UI --------------------------------------------------

function resetUiForNewUpload() {
  uploadBtn.disabled = true;
  resultsSection.classList.add('hidden');
  messageBanner.classList.add('hidden');
  statusPanel.classList.remove('hidden');

  statusStepsList.innerHTML = PROCESSING_STAGES
    .map((stage) => `<li data-key="${stage.key}">${stage.label}</li>`)
    .join('');
}

function runStageAnimation() {
  let index = 0;
  const items = statusStepsList.querySelectorAll('li');

  const advance = () => {
    if (index > 0) {
      items[index - 1].classList.remove('active');
      items[index - 1].classList.add('done');
    }
    // Stop one step before the final "done" stage — that one is only
    // marked complete once the real server response comes back.
    if (index < items.length - 1) {
      items[index].classList.add('active');
      items[index].querySelector('.spinner') ||
        items[index].insertAdjacentHTML('afterbegin', '<span class="spinner"></span>');
      index += 1;
    }
  };

  advance();
  stageTimer = setInterval(advance, 650);
}

function completeStages() {
  clearInterval(stageTimer);
  const items = statusStepsList.querySelectorAll('li');
  items.forEach((item) => {
    item.classList.remove('active');
    item.classList.add('done');
    const spinner = item.querySelector('.spinner');
    if (spinner) spinner.remove();
  });
}

function stopStageAnimation() {
  clearInterval(stageTimer);
}

function showMessage(type, text) {
  messageBanner.textContent = text;
  messageBanner.className = `message-banner ${type}`;
}

// --- Rendering results -------------------------------------------------

function renderResults(data) {
  renderMetadata(data.metadata);
  document.getElementById('markdown-output').textContent = data.markdown || '';
  document.getElementById('summary-card').textContent = data.summary || 'No summary generated.';
  renderTopics(data.topics || []);
  renderKeyPoints(data.keyPoints || []);

  resultsSection.classList.remove('hidden');
  resultsSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function renderMetadata(metadata) {
  const container = document.getElementById('metadata-cards');
  if (!metadata) {
    container.innerHTML = '';
    return;
  }

  const cards = [
    { label: 'File Name', value: metadata.fileName },
    { label: 'Pages', value: metadata.pageCount },
    { label: 'Word Count', value: metadata.wordCount?.toLocaleString?.() ?? metadata.wordCount },
    { label: 'File Size', value: metadata.fileSizeReadable },
  ];

  container.innerHTML = cards
    .map(
      (card) => `
        <div class="metadata-card">
          <div class="label">${card.label}</div>
          <div class="value">${escapeHtml(String(card.value))}</div>
        </div>`,
    )
    .join('');
}

function renderTopics(topics) {
  const container = document.getElementById('topics-badges');
  container.innerHTML = topics
    .map((topic) => `<span class="badge">${escapeHtml(topic)}</span>`)
    .join('');
}

function renderKeyPoints(keyPoints) {
  const container = document.getElementById('key-points-list');
  container.innerHTML = keyPoints
    .map((point) => `<li>${escapeHtml(point)}</li>`)
    .join('');
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}
