'use strict';

const STORAGE_KEY = 'certificateRecipientName';
const TEMPLATE_PATH = 'certificate-template.png';
const CANVAS_WIDTH = 2048;
const CANVAS_HEIGHT = 1448;

// Name placement for the supplied certificate image. Adjust these values only
// if the certificate background is replaced with a different design.
const NAME_CENTER_X = 1024;
const NAME_CENTER_Y = 600;
const MAX_NAME_WIDTH = 1120;
const START_FONT_SIZE = 142;
const MIN_FONT_SIZE = 54;
const NAME_COLOR = '#d5a21c';

function normalizeName(value) {
  return value.trim().replace(/\s+/g, ' ');
}

function safeFileName(value) {
  return normalizeName(value).normalize('NFKD').replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '').toLowerCase() || 'recipient';
}

// Page 2: validate and temporarily store the recipient name, then continue.
const nameForm = document.getElementById('nameForm');
if (nameForm) {
  const nameInput = document.getElementById('fullName');
  const formError = document.getElementById('formError');
  nameInput.value = sessionStorage.getItem(STORAGE_KEY) || '';

  nameForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const name = normalizeName(nameInput.value);
    if (name.length < 2) {
      formError.textContent = 'Please enter your full name (at least 2 characters).';
      nameInput.focus();
      return;
    }
    if (name.length > 80) {
      formError.textContent = 'Your name must be 80 characters or fewer.';
      nameInput.focus();
      return;
    }
    sessionStorage.setItem(STORAGE_KEY, name);
    window.location.href = 'certificate.html';
  });

  nameInput.addEventListener('input', () => { formError.textContent = ''; });
}

// Page 3: draw the clean template and overlay only the recipient's name.
const canvas = document.getElementById('certificateCanvas');
if (canvas) {
  const ctx = canvas.getContext('2d');
  const errorText = document.getElementById('certificateError');
  const pngButton = document.getElementById('downloadPng');
  const pdfButton = document.getElementById('downloadPdf');
  const name = sessionStorage.getItem(STORAGE_KEY);
  const template = new Image();
  let certificateReady = false;

  function showError(message) { errorText.textContent = message; }

  function drawCertificate() {
    ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    ctx.drawImage(template, 0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    let fontSize = START_FONT_SIZE;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = NAME_COLOR;
    ctx.strokeStyle = '#8d6711';
    ctx.lineJoin = 'round';

    while (fontSize > MIN_FONT_SIZE) {
      ctx.font = `${fontSize}px "Allura", cursive`;
      if (ctx.measureText(name).width <= MAX_NAME_WIDTH) break;
      fontSize -= 2;
    }

    ctx.font = `${fontSize}px "Allura", cursive`;
    ctx.lineWidth = Math.max(1, fontSize / 110);
    ctx.strokeText(name, NAME_CENTER_X, NAME_CENTER_Y, MAX_NAME_WIDTH);
    ctx.fillText(name, NAME_CENTER_X, NAME_CENTER_Y, MAX_NAME_WIDTH);
    certificateReady = true;
    pngButton.disabled = false;
    pdfButton.disabled = false;
  }

  if (!name) {
    showError('No name was entered. Please return to the name page and enter your full name.');
    pngButton.disabled = true;
    pdfButton.disabled = true;
  } else {
    template.onload = async () => {
      try {
        if (document.fonts && document.fonts.load) {
          await document.fonts.load(`${START_FONT_SIZE}px "Allura"`);
        }
      } catch (_) { /* A cursive fallback will be used if the font is unavailable. */ }
      drawCertificate();
    };
    template.onerror = () => showError('The certificate image could not be loaded. Make sure certificate-template.png is beside the HTML files.');
    template.src = TEMPLATE_PATH;
  }

  pngButton.addEventListener('click', () => {
    if (!certificateReady) return;
    const link = document.createElement('a');
    link.download = `${safeFileName(name)}-certificate.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  });

  pdfButton.addEventListener('click', () => {
    if (!certificateReady) return;
    if (!window.jspdf || !window.jspdf.jsPDF) {
      showError('The PDF service could not load. Please check your internet connection and try again.');
      return;
    }
    const { jsPDF } = window.jspdf;
    const pdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4', compress: true });
    pdf.addImage(canvas.toDataURL('image/png'), 'PNG', 0, 0, 297, 210, undefined, 'FAST');
    pdf.save(`${safeFileName(name)}-certificate.pdf`);
  });

  const startOver = document.getElementById('startOver');
  if (startOver) {
    startOver.addEventListener('click', () => sessionStorage.removeItem(STORAGE_KEY));
  }
}
