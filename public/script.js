// ============================================
// Dispatch Desk — frontend logic
// Talks to the same Express server that serves
// this page, so all API calls use relative paths
// like "/api/shorten" (no CORS setup needed).
// ============================================

const form = document.getElementById('shorten-form');
const originalUrlInput = document.getElementById('originalUrl');
const customCodeInput = document.getElementById('customCode');
const submitBtn = document.getElementById('submit-btn');
const formError = document.getElementById('form-error');

const resultSection = document.getElementById('result');
const resultCode = document.getElementById('result-code');
const visitLink = document.getElementById('visit-link');
const copyBtn = document.getElementById('copy-btn');
const stampDate = document.getElementById('stamp-date');

const manifestBody = document.getElementById('manifest-body');
const refreshBtn = document.getElementById('refresh-btn');

// Reserved filenames that live in /public — a custom tag can't reuse these,
// otherwise the short link would be shadowed by the real static file.
const RESERVED_CODES = ['index.html', 'styles.css', 'script.js', 'favicon.ico', 'api'];

function showError(message) {
  formError.textContent = message;
  formError.hidden = false;
}

function clearError() {
  formError.hidden = true;
  formError.textContent = '';
}

function formatDate(isoString) {
  const d = new Date(isoString);
  return d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
}

// Builds one manifest row using DOM APIs (not innerHTML) so that whatever
// URL a person pastes in is always shown as plain text, never parsed as HTML.
function buildManifestRow(entry) {
  const tr = document.createElement('tr');

  const codeTd = document.createElement('td');
  codeTd.className = 'code';
  codeTd.textContent = entry.shortCode;

  const destTd = document.createElement('td');
  destTd.className = 'dest';
  destTd.textContent = entry.originalUrl;
  destTd.title = entry.originalUrl;

  const clicksTd = document.createElement('td');
  clicksTd.textContent = entry.clicks;

  const dateTd = document.createElement('td');
  dateTd.textContent = formatDate(entry.createdAt);

  tr.append(codeTd, destTd, clicksTd, dateTd);
  return tr;
}

function renderManifest(urls) {
  manifestBody.innerHTML = '';
  if (!urls || urls.length === 0) {
    const tr = document.createElement('tr');
    const td = document.createElement('td');
    td.colSpan = 4;
    td.className = 'empty';
    td.textContent = "Nothing dispatched yet — tag your first link above.";
    tr.appendChild(td);
    manifestBody.appendChild(tr);
    return;
  }
  urls.forEach((entry) => manifestBody.appendChild(buildManifestRow(entry)));
}

async function loadManifest() {
  try {
    const res = await fetch('/api/urls');
    const data = await res.json();
    renderManifest(data);
  } catch (err) {
    manifestBody.innerHTML = '';
    const tr = document.createElement('tr');
    const td = document.createElement('td');
    td.colSpan = 4;
    td.className = 'empty';
    td.textContent = 'Could not reach the server — check that it is running.';
    tr.appendChild(td);
    manifestBody.appendChild(tr);
  }
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  clearError();

  const originalUrl = originalUrlInput.value.trim();
  const customCode = customCodeInput.value.trim();

  if (customCode && RESERVED_CODES.includes(customCode.toLowerCase())) {
    showError(`"${customCode}" is reserved — pick a different tag.`);
    return;
  }

  submitBtn.disabled = true;
  submitBtn.textContent = 'Dispatching…';

  try {
    const res = await fetch('/api/shorten', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ originalUrl, customCode: customCode || undefined }),
    });
    const data = await res.json();

    if (!res.ok) {
      showError(data.message || 'Something went wrong — please try again.');
      return;
    }

    // Show the result card with a fresh stamp animation
    resultSection.hidden = false;
    resultCode.textContent = data.shortCode;
    visitLink.href = data.shortUrl;
    stampDate.textContent = new Date().toLocaleDateString(undefined, {
      year: 'numeric', month: 'short', day: 'numeric',
    });

    // Restart the stamp-in animation each time a new code is generated
    const svg = document.querySelector('.stamp-svg');
    svg.style.animation = 'none';
    void svg.offsetWidth; // force reflow so the animation can replay
    svg.style.animation = '';

    form.reset();
    loadManifest();
  } catch (err) {
    showError('Could not reach the server — check that it is running.');
  } finally {
    submitBtn.disabled = false;
    submitBtn.innerHTML = 'Dispatch <span aria-hidden="true">&rarr;</span>';
  }
});

copyBtn.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(visitLink.href);
    const original = copyBtn.textContent;
    copyBtn.textContent = 'Copied!';
    setTimeout(() => { copyBtn.textContent = original; }, 1500);
  } catch (err) {
    // Clipboard API can fail on non-HTTPS/older browsers — fall back silently
    showError('Could not copy automatically — select and copy the link manually.');
  }
});

refreshBtn.addEventListener('click', loadManifest);

// Initial load
loadManifest();
