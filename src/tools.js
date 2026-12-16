const tool = "background-remover";
const get = id => document.getElementById(id);
const form = get('form');
const status = get('status');
const results = get('results');
const files = get('files');
const queue = get('queue');
let selected = [];
const urls = [];

function renderQueue() {
  queue.replaceChildren();
  selected.forEach((file, index) => {
    const row = document.createElement('li');
    row.className = 'file-row';
    const name = document.createElement('span');
    name.textContent = file.name;
    row.append(name);
    for (const [label, delta] of [['Up', -1], ['Down', 1], ['Remove', 0]]) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = label;
      button.setAttribute('aria-label', label + ' ' + file.name);
      button.disabled = delta !== 0 && !selected[index + delta];
      button.addEventListener('click', () => {
        if (delta === 0) selected.splice(index, 1);
        else [selected[index], selected[index + delta]] = [selected[index + delta], selected[index]];
        renderQueue();
      });
      row.append(button);
    }
    queue.append(row);
  });
}

files?.addEventListener('change', () => {
  if (files.files.length) {
    selected = files.multiple ? [...selected, ...files.files] : [...files.files];
    renderQueue();
    status.textContent = '';
  }
  files.value = '';
});

function addResult(blob, name, detail = '') {
  const url = URL.createObjectURL(blob);
  urls.push(url);
  const card = document.createElement('article');
  card.className = 'result';
  if (blob.type.startsWith('image/')) {
    const image = document.createElement('img');
    image.src = url;
    image.alt = 'Preview of ' + name;
    card.append(image);
  }
  const link = document.createElement('a');
  link.className = 'download';
  link.href = url;
  link.download = name;
  link.textContent = 'Download ' + name;
  card.append(link);
  if (detail) {
    const caption = document.createElement('p');
    caption.textContent = detail;
    card.append(caption);
  }
  results.append(card);
}

const stem = name => name.replace(/\.[^.]+$/, '');
const kb = size => (size / 1024).toFixed(1) + ' KB';

async function cutout(file) {
  status.textContent = 'Loading the background removal model…';
  const { removeBackground } = await import('@imgly/background-removal');
  const blob = await removeBackground(file, {
    model: 'isnet_quint8',
    output: { format: 'image/png' },
    progress: (key, current, total) => {
      status.textContent = key.startsWith('fetch:') && total > 0
        ? 'Loading model files… ' + Math.min(100, Math.round(current / total * 100)) + '%'
        : 'Removing the background…';
    },
  });
  addResult(blob, stem(file.name) + '-transparent.png');
}

form.addEventListener('submit', async event => {
  event.preventDefault();
  const input = [...selected];
  if (tool !== 'qr-code-generator' && input.length < (tool === 'pdf-merger' ? 2 : 1)) {
    status.textContent = tool === 'pdf-merger' ? 'Add at least two PDFs.' : 'Choose an image first.';
    return;
  }
  const controls = [...form.querySelectorAll('button, input, select, textarea')].filter(element => !element.disabled);
  for (const control of controls) control.disabled = true;
  results.replaceChildren();
  for (const url of urls.splice(0)) URL.revokeObjectURL(url);
  status.textContent = 'Processing…';
  try {
    await cutout(input[0]);
    status.textContent = 'Ready to download.';
  } catch (error) {
    status.textContent = error.message || 'Processing failed. Try a smaller file.';
  } finally {
    for (const control of controls) control.disabled = false;
    if (queue) renderQueue();
  }
});
