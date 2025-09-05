// ===========================
// Configurable constants
// ===========================

// INTERPRETATION: Output resolution for landscape format (16:9 aspect ratio).
const CANVAS_WIDTH = 1920;
const CANVAS_HEIGHT = 1080;

// INTERPRETATION: Background. Use null for solid fallback color.
// Example: './images/background.jpg'
const BACKGROUND_IMAGE = null;

// INTERPRETATION: Max size for uploaded images before downscaling (performance/memory safety)
const MAX_UPLOAD_DIM = 8000; // px

// INTERPRETATION: Overlay options. Add keys for each PNG in images/.
// For landscape, we'll use the landscape versions of overlay images.
const OVERLAY_IMAGES = {
  none: null,                           // no overlay
  art: './images/artsomelandscape.png',          // art overlay landscape
  celebration: './images/celebrationsomelandscape.png', // celebration overlay landscape
  education: './images/educationsomelandscape.png',     // education overlay landscape
  memes: './images/memesomelandscape.png',       // memes overlay landscape
  news: './images/newsomelandscape.png',        // news overlay landscape
  sports: './images/sportassomelandscape.png'     // sports overlay landscape
};

// INTERPRETATION: Profile image target area for landscape format.
// Centered on canvas for better composition
const PROFILE_SIZE = 400; // width=height
const PROFILE_X = Math.round((CANVAS_WIDTH - PROFILE_SIZE) / 2);  // horizontally centered
const PROFILE_Y = Math.round((CANVAS_HEIGHT - PROFILE_SIZE) / 2);  // vertically centered

// INTERPRETATION: Text system for landscape format. Centered horizontally on canvas.
const FONT_FAMILY = 'Calimate, Arial, sans-serif'; // uses your local Calimate font
const FONT_SIZE = 80;     // Name size (slightly smaller for landscape)
const FONT_WEIGHT = 300;  // Name weight (CalimateBook)
const TEXT_X = Math.round(CANVAS_WIDTH / 2);        // Horizontally centered positioning
const TEXT_Y = 680;       // Vertically centered positioning
const TEXT_COLOR = '#f2f2f2';
const HEADLINE_TEXT_COLOR = '#1f1740'; // Headline text color

// INTERPRETATION: Left and right margins for centered text wrapping.
const TEXT_MARGIN = 100;  // margin from both left and right edges

// INTERPRETATION: Line-height and spacing controls for text
const NAME_LINE_HEIGHT_MULT = 1.1;   // was ~1.1
const JOB_LINE_HEIGHT_MULT = 1.35;    // was ~1.25
const BETWEEN_BLOCKS_GAP_MULT = 2.5; // spacing between name and job in units of job font size

// INTERPRETATION: Headline background pill configuration
const HEADLINE_BG_ENABLED = true;            // always draw background behind headline
const HEADLINE_BG_PRESETS = {
  art: '#f932c0',
  celebration: '#adff02',
  education: '#ff5f1f',
  memes: '#ee2242',
  news: '#44eeff',
  sports: '#ffff00'
};

// INTERPRETATION: Canvas background color presets
const BACKGROUND_COLOR_PRESETS = {
  art: '#f932c0',
  celebration: '#adff02',
  education: '#ff5f1f',
  memes: '#ee2242',
  news: '#44eeff',
  sports: '#ffff00',
  default: '#2c3e50'
};
const HEADLINE_BG_PADDING_X = 40;           // px left/right padding inside pill
const HEADLINE_BG_PADDING_Y = 18;           // px top/bottom padding inside pill
const HEADLINE_BG_RADIUS = 22;              // corner radius
const HEADLINE_VERTICAL_NUDGE = 6;          // px baseline nudge to visually center text in pill
const HEADLINE_MAX_WIDTH = 1000;            // maximum width for headline text/background before wrapping

// ===========================
// State
// ===========================
const state = {
  profileImage: null,
  overlayType: 'none',
  profileScale: 1,
  profileOffsetX: 0,
  profileOffsetY: 0,
  fitMode: 'cover', // 'cover' | 'contain'
  name: '',
  job: '',
  headlineBgColor: HEADLINE_BG_PRESETS.celebration,
  headlineBgPreset: 'celebration',
  showLYS: false,
  backgroundColor: BACKGROUND_COLOR_PRESETS.default,
  backgroundPreset: 'default'
};

const imageCache = {
  background: null,
  overlay: {}
};

// ===========================
// Elements
// ===========================
const canvas = document.getElementById('main-canvas');
const ctx = canvas.getContext('2d');

const canvasContainer = document.querySelector('.canvas-container');

const profileInput = document.getElementById('profileInput');
const overlayModeRadios = document.querySelectorAll('input[name="overlayMode"]');
const scaleControl = document.getElementById('scaleControl');
const posX = document.getElementById('positionX');
const posY = document.getElementById('positionY');
const scaleValue = document.getElementById('scaleValue');
const posXValue = document.getElementById('posXValue');
const posYValue = document.getElementById('posYValue');

const nameInput = document.getElementById('nameInput');
const jobInput = document.getElementById('jobInput');
const updateTextBtn = document.getElementById('updateText');
const downloadBtn = document.getElementById('download');

const headlineBgPresetRadios = document.querySelectorAll('input[name="headlineBgPreset"]');
const headlineBgCustomInput = document.getElementById('headlineBgCustom');
const showLysCheckbox = document.getElementById('showLys');
// Background color controls removed

// ===========================
// Helpers
// ===========================
function loadImage(src) {
  return new Promise((resolve, reject) => {
    if (!src) return resolve(null);
    const img = new Image();
    // crossOrigin can cause issues for local files; omit unless needed for remote assets
    // img.crossOrigin = 'anonymous';
    img.onload = () => {
      console.debug('[overlay] loaded image:', src, img.width + 'x' + img.height);
      resolve(img);
    };
    img.onerror = (e) => {
      console.warn('[overlay] failed to load image:', src, e);
      reject(e);
    };
    img.src = src;
  });
}

// Reads a File/Blob, optionally downscales very large images, and returns a dataURL
function readImageFileToDataURL(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = () => {
      const src = reader.result;
      const img = new Image();
      img.onload = () => {
        let { width, height } = img;
        const maxDim = Math.max(width, height);
        if (maxDim <= MAX_UPLOAD_DIM) {
          // No resizing needed
          return resolve(src);
        }
        // Downscale to MAX_UPLOAD_DIM keeping aspect ratio
        const scale = MAX_UPLOAD_DIM / maxDim;
        const targetW = Math.round(width * scale);
        const targetH = Math.round(height * scale);
        const off = document.createElement('canvas');
        off.width = targetW;
        off.height = targetH;
        const octx = off.getContext('2d');
        octx.imageSmoothingQuality = 'high';
        octx.drawImage(img, 0, 0, targetW, targetH);
        try {
          const out = off.toDataURL('image/jpeg', 0.92); // INTERPRETATION: change format/quality if needed
          resolve(out);
        } catch (e) {
          // Fallback to original
          resolve(src);
        }
      };
      img.onerror = reject;
      img.src = src;
    };
    reader.readAsDataURL(file);
  });
}

function setProfileFromDataURL(dataURL, shouldPersist = false) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      state.profileImage = img;
      // Reset transform so initial placement is centered
      state.profileScale = 1;
      state.profileOffsetX = 0;
      state.profileOffsetY = 0;
      redrawMainCanvas();
      resolve();
    };
    img.onerror = reject;
    img.src = dataURL;
  });
}

function loadPersistedPhotoIfAny() {
  try {
    const saved = localStorage.getItem('profileImageDataURL');
    if (saved) {
      return setProfileFromDataURL(saved, false);
    }
  } catch {}
  return Promise.resolve();
}

function drawBackground(targetCtx) {
  targetCtx.save();
  targetCtx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  if (imageCache.background) {
    // INTERPRETATION: If background must be contained (not stretched), change draw strategy here.
    targetCtx.drawImage(imageCache.background, 0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  } else {
    // Use selected background color
    targetCtx.fillStyle = state.backgroundColor;
    targetCtx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  }
  targetCtx.restore();
}

// Simple word wrapper
function wrapText(context, text, x, y, maxWidth, lineHeight) {
  if (!text) return y;
  let cursorY = y;
  const paragraphs = String(text).split('\n');
  for (let p = 0; p < paragraphs.length; p++) {
    const words = paragraphs[p].split(' ');
    let line = '';
    for (let n = 0; n < words.length; n++) {
      const testLine = line ? line + ' ' + words[n] : words[n];
      const testWidth = context.measureText(testLine).width;
      if (testWidth > maxWidth && n > 0) {
        context.fillText(line, x, cursorY);
        line = words[n];
        cursorY += lineHeight;
      } else {
        line = testLine;
      }
    }
    if (line) context.fillText(line, x, cursorY);
    if (p < paragraphs.length - 1) cursorY += lineHeight; // add line for explicit break
  }
  return cursorY;
}

// Measures how the text will wrap without drawing.
function measureWrappedLines(context, text, maxWidth) {
  const lines = [];
  const widths = [];
  if (!text) return { lines, widths };
  const words = text.split(' ');
  let line = '';
  for (let n = 0; n < words.length; n++) {
    const testLine = line ? line + ' ' + words[n] : words[n];
    const w = context.measureText(testLine).width;
    if (w > maxWidth && n > 0) {
      lines.push(line);
      widths.push(context.measureText(line).width);
      line = words[n];
    } else {
      line = testLine;
    }
  }
  if (line) { lines.push(line); widths.push(context.measureText(line).width); }
  return { lines, widths };
}

// Measures how the text will wrap for centered alignment.
function measureWrappedLinesCentered(context, text, maxWidth) {
  return measureWrappedLines(context, text, maxWidth);
}

// Centered text wrapper
function wrapTextCentered(context, text, x, y, maxWidth, lineHeight) {
  if (!text) return y;
  let cursorY = y;
  const paragraphs = String(text).split('\n');
  for (let p = 0; p < paragraphs.length; p++) {
    const words = paragraphs[p].split(' ');
    let line = '';
    for (let n = 0; n < words.length; n++) {
      const testLine = line ? line + ' ' + words[n] : words[n];
      const testWidth = context.measureText(testLine).width;
      if (testWidth > maxWidth && n > 0) {
        context.fillText(line, x, cursorY);
        line = words[n];
        cursorY += lineHeight;
      } else {
        line = testLine;
      }
    }
    if (line) context.fillText(line, x, cursorY);
    if (p < paragraphs.length - 1) cursorY += lineHeight; // add line for explicit break
  }
  return cursorY;
}

function roundedRectPath(ctx, x, y, w, h, r) {
  const radius = Math.min(r, h / 2, w / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

// Rounded only on right side (top-right and bottom-right), square on left
function roundedRectRightPath(ctx, x, y, w, h, r) {
  const radius = Math.min(r, h / 2, w / 2);
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x, y + h);
  ctx.lineTo(x, y);
  ctx.closePath();
}

// Draws the user's profile image in the target square area, with scale and offsets.
function drawProfile(targetCtx) {
  if (!state.profileImage) return;

  const img = state.profileImage;
  // INTERPRETATION: Fit mode 'cover' (default) or 'contain'
  const coverScale = Math.max(PROFILE_SIZE / img.width, PROFILE_SIZE / img.height);
  const containScale = Math.min(PROFILE_SIZE / img.width, PROFILE_SIZE / img.height);
  const scaleBase = state.fitMode === 'contain' ? containScale : coverScale;
  const scale = scaleBase * state.profileScale;

  const drawW = img.width * scale;
  const drawH = img.height * scale;

  const centerX = PROFILE_X + PROFILE_SIZE / 2 + state.profileOffsetX;
  const centerY = PROFILE_Y + PROFILE_SIZE / 2 + state.profileOffsetY;

  const drawX = Math.round(centerX - drawW / 2);
  const drawY = Math.round(centerY - drawH / 2);

  targetCtx.save();
  targetCtx.imageSmoothingQuality = 'high';
  targetCtx.drawImage(img, drawX, drawY, drawW, drawH);
  targetCtx.restore();
}

// Draws overlay PNG if selected.
function drawOverlay(targetCtx) {
  const type = state.overlayType;
  const overlayImg = imageCache.overlay[type] || null;
  if (overlayImg) {
    // INTERPRETATION: If overlay should not stretch, adjust drawing here.
    targetCtx.drawImage(overlayImg, 0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  } else if (type !== 'none') {
    console.debug('[overlay] no image in cache for type:', type, 'path:', OVERLAY_IMAGES[type]);
  }
}

// Draws the name and job/company with word wrapping.
function drawTextOnOverlay(targetCtx) {
  const fullMaxWidth = CANVAS_WIDTH - (TEXT_MARGIN * 2);
  const nameMaxWidth = Math.min(fullMaxWidth, HEADLINE_MAX_WIDTH);

  // Name
  targetCtx.font = `${FONT_WEIGHT} ${FONT_SIZE}px ${FONT_FAMILY}`;
  targetCtx.textBaseline = 'alphabetic';
  targetCtx.textAlign = 'center'; // Center alignment

  // Optional LYS label above headline
  if (state.showLYS) {
    targetCtx.save();
    const lysSize = FONT_SIZE; // same size as headline
    const lysWeight = 700; // bold weight (CalimateBold)
    targetCtx.font = `${lysWeight} ${lysSize}px ${FONT_FAMILY}`;
    targetCtx.fillStyle = '#ffffff'; // white color
    targetCtx.textAlign = 'center';
    const lysY = TEXT_Y - Math.round(FONT_SIZE * 1.2);
    targetCtx.fillText('LYS', TEXT_X, lysY);
    targetCtx.restore();
  }

  // Draw headline background pill first (behind text)
  if (HEADLINE_BG_ENABLED) {
    const { lines, widths } = measureWrappedLinesCentered(targetCtx, state.name, nameMaxWidth);
    const nameLineHeight = Math.round(FONT_SIZE * NAME_LINE_HEIGHT_MULT);
    const metrics = targetCtx.measureText('Mg');
    const ascent = Math.round(metrics.actualBoundingBoxAscent || FONT_SIZE * 0.8);
    const descent = Math.round(metrics.actualBoundingBoxDescent || FONT_SIZE * 0.2);
    const blockHeight = lines.length > 0
      ? ascent + descent + (lines.length - 1) * nameLineHeight
      : ascent + descent;
    const blockWidth = widths.length > 0 ? Math.ceil(Math.max(...widths)) : 0;
    const rectX = TEXT_X - (blockWidth / 2) - HEADLINE_BG_PADDING_X;
    const rectY = TEXT_Y - ascent - HEADLINE_BG_PADDING_Y;
    const rectW = blockWidth + HEADLINE_BG_PADDING_X * 2;
    const rectH = blockHeight + HEADLINE_BG_PADDING_Y * 2;

    if (rectW > 0 && rectH > 0) {
      targetCtx.save();
      targetCtx.fillStyle = state.headlineBgColor;
      roundedRectPath(targetCtx, rectX, rectY, rectW, rectH, HEADLINE_BG_RADIUS);
      targetCtx.fill();
      targetCtx.restore();
    }
  }

  // Now draw the headline text on top
  targetCtx.fillStyle = HEADLINE_TEXT_COLOR;
  targetCtx.textAlign = 'center';
  let y = TEXT_Y + HEADLINE_VERTICAL_NUDGE; // nudge baseline for better visual centering
  const nameLineHeight = Math.round(FONT_SIZE * NAME_LINE_HEIGHT_MULT); // INTERPRETATION: adjust leading for brand
  y = wrapTextCentered(targetCtx, state.name, TEXT_X, y, nameMaxWidth, nameLineHeight);

  // Job/company (lighter/smaller)
  const jobSize = Math.round(FONT_SIZE * 0.55); // INTERPRETATION: adjust sizing ratio
  const jobWeight = 300;                        // CalimateBook
  const jobLineHeight = Math.round(jobSize * JOB_LINE_HEIGHT_MULT);

  y += Math.round(jobSize * BETWEEN_BLOCKS_GAP_MULT); // spacing between name and job
  // Subtitle color remains the general TEXT_COLOR
  targetCtx.fillStyle = TEXT_COLOR;
  targetCtx.font = `${jobWeight} ${jobSize}px ${FONT_FAMILY}`;
  targetCtx.textAlign = 'center';
  
  wrapTextCentered(targetCtx, state.job, TEXT_X, y, nameMaxWidth, jobLineHeight);
}

// Main composite (Background → Profile → Overlay+Text)
function redrawMainCanvas() {
  ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  // 1) Background
  drawBackground(ctx);

  // 2) Profile photo behind the overlay
  drawProfile(ctx);

  // 3) Overlay + Text on a separate layer (keeps layering clean)
  const overlayCanvas = document.createElement('canvas');
  overlayCanvas.width = CANVAS_WIDTH;
  overlayCanvas.height = CANVAS_HEIGHT;
  const overlayCtx = overlayCanvas.getContext('2d');

  // INTERPRETATION: If you want text UNDER the overlay artwork, swap the order here.
  drawOverlay(overlayCtx);     // overlay art
  drawTextOnOverlay(overlayCtx); // text

  // Composite the overlay layer
  ctx.drawImage(overlayCanvas, 0, 0);
}

// Rebuilds the final image for export to JPG
function downloadCanvas() {
  const outCanvas = document.createElement('canvas');
  outCanvas.width = CANVAS_WIDTH;
  outCanvas.height = CANVAS_HEIGHT;
  const outCtx = outCanvas.getContext('2d');

  drawBackground(outCtx);
  drawProfile(outCtx);

  const tempCanvas = document.createElement('canvas');
  tempCanvas.width = CANVAS_WIDTH;
  tempCanvas.height = CANVAS_HEIGHT;
  const tempCtx = tempCanvas.getContext('2d');

  drawOverlay(tempCtx);
  drawTextOnOverlay(tempCtx);

  outCtx.drawImage(tempCanvas, 0, 0);

  const link = document.createElement('a');
  link.download = 'lyssome-landscape.jpg'; // INTERPRETATION: rename per brand/event
  link.href = outCanvas.toDataURL('image/jpeg', 0.92); // INTERPRETATION: quality tradeoff
  link.click();
}

// ===========================
// Initialization
// ===========================
async function initImages() {
  // Background
  imageCache.background = await loadImage(BACKGROUND_IMAGE).catch(() => null);

  // Overlays
  const entries = Object.entries(OVERLAY_IMAGES);
  await Promise.all(entries.map(async ([key, src]) => {
    imageCache.overlay[key] = await loadImage(src).catch(() => null);
  }));
}

function initControls() {
  // Defaults
  overlayModeRadios.forEach(radio => {
    if (radio.value === state.overlayType) {
      radio.checked = true;
    }
  });
  scaleControl.value = String(state.profileScale);
  posX.value = String(state.profileOffsetX);
  posY.value = String(state.profileOffsetY);
  if (showLysCheckbox) showLysCheckbox.checked = state.showLYS;
  
  // Background color controls removed

  const syncLabels = () => {
    document.getElementById('scaleValue').textContent = Number(scaleControl.value).toFixed(2);
    document.getElementById('posXValue').textContent = posX.value;
    document.getElementById('posYValue').textContent = posY.value;
  };
  syncLabels();

  // Events
  profileInput.addEventListener('change', async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    
    // Show file info
    const fileInfo = document.getElementById('fileInfo');
    const fileName = document.getElementById('fileName');
    if (fileInfo && fileName) {
      fileName.textContent = file.name;
      fileInfo.style.display = 'flex';
    }
    
    const dataURL = await readImageFileToDataURL(file).catch(() => null);
    if (!dataURL) return;
    await setProfileFromDataURL(dataURL, false);
  });

  // Remove file functionality
  const removeFileBtn = document.getElementById('removeFile');
  if (removeFileBtn) {
    removeFileBtn.addEventListener('click', () => {
      profileInput.value = '';
      state.profileImage = null;
      const fileInfo = document.getElementById('fileInfo');
      if (fileInfo) {
        fileInfo.style.display = 'none';
      }
      redrawMainCanvas();
    });
  }

  overlayModeRadios.forEach(radio => {
    radio.addEventListener('change', async () => {
      if (radio.checked) {
        state.overlayType = radio.value;
        
        // Sync headline background with overlay selection (except for 'none')
        if (radio.value !== 'none' && HEADLINE_BG_PRESETS[radio.value]) {
          state.headlineBgPreset = radio.value;
          state.headlineBgColor = HEADLINE_BG_PRESETS[radio.value];
          
          // Update the corresponding headline background radio button
          headlineBgPresetRadios.forEach(bgRadio => {
            bgRadio.checked = (bgRadio.value === radio.value);
          });
          
          // Hide custom color input if it was shown
          if (headlineBgCustomInput) {
            headlineBgCustomInput.style.display = 'none';
          }
        }
        
        // Lazy-load overlay on demand if it wasn't available during init
        const type = state.overlayType;
        if (!imageCache.overlay[type] && OVERLAY_IMAGES[type]) {
          try {
            imageCache.overlay[type] = await loadImage(OVERLAY_IMAGES[type]);
          } catch (err) {
            console.warn('Failed to load overlay image for type:', type, OVERLAY_IMAGES[type], err);
            imageCache.overlay[type] = null;
          }
        }
        redrawMainCanvas();
      }
    });
  });

  scaleControl.addEventListener('input', () => {
    state.profileScale = Number(scaleControl.value);
    syncLabels();
    redrawMainCanvas();
  });

  posX.addEventListener('input', () => {
    state.profileOffsetX = Number(posX.value);
    syncLabels();
    redrawMainCanvas();
  });

  posY.addEventListener('input', () => {
    state.profileOffsetY = Number(posY.value);
    syncLabels();
    redrawMainCanvas();
  });

  document.getElementById('updateText').addEventListener('click', () => {
    state.name = nameInput.value || '';
    state.job = jobInput.value || '';
    redrawMainCanvas();
  });

  document.getElementById('download').addEventListener('click', () => {
    downloadCanvas();
  });


  // Headline background controls
  headlineBgPresetRadios.forEach(radio => {
    if (radio.value === state.headlineBgPreset) {
      radio.checked = true;
    }
    radio.addEventListener('change', () => {
      if (radio.checked) {
        const v = radio.value;
        state.headlineBgPreset = v;
        if (v === 'custom') {
          if (headlineBgCustomInput) headlineBgCustomInput.style.display = '';
        } else {
          if (headlineBgCustomInput) headlineBgCustomInput.style.display = 'none';
          state.headlineBgColor = HEADLINE_BG_PRESETS[v] || state.headlineBgColor;
          redrawMainCanvas();
        }
      }
    });
  });
  
  // initial toggle state for custom input
  if (headlineBgCustomInput) {
    headlineBgCustomInput.style.display = state.headlineBgPreset === 'custom' ? '' : 'none';
  }
  if (headlineBgCustomInput) {
    headlineBgCustomInput.addEventListener('input', () => {
      if (state.headlineBgPreset === 'custom') {
        state.headlineBgColor = headlineBgCustomInput.value;
        redrawMainCanvas();
      }
    });
  }

  // Background color controls removed

  // LYS toggle
  if (showLysCheckbox) {
    showLysCheckbox.addEventListener('change', () => {
      state.showLYS = !!showLysCheckbox.checked;
      redrawMainCanvas();
    });
  }

  // Drag & Drop support on canvas container
  if (canvasContainer) {
    const cancel = (ev) => { ev.preventDefault(); ev.stopPropagation(); };
    ['dragenter', 'dragover'].forEach(evt => canvasContainer.addEventListener(evt, (e) => {
      cancel(e);
      canvasContainer.classList.add('drag-over');
    }));
    ;['dragleave', 'drop'].forEach(evt => canvasContainer.addEventListener(evt, (e) => {
      cancel(e);
      canvasContainer.classList.remove('drag-over');
    }));
    canvasContainer.addEventListener('drop', async (e) => {
      const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      if (!file) return;
      const dataURL = await readImageFileToDataURL(file).catch(() => null);
      if (!dataURL) return;
      await setProfileFromDataURL(dataURL, true);
    });
  }

  // Paste support (from clipboard) - only when not focused on text inputs
  document.addEventListener('paste', async (e) => {
    // Check if the active element is a text input or textarea
    const activeElement = document.activeElement;
    if (activeElement && (
      activeElement.tagName === 'INPUT' || 
      activeElement.tagName === 'TEXTAREA' ||
      activeElement.isContentEditable
    )) {
      return; // Let the default paste behavior handle text inputs
    }

    const items = e.clipboardData && e.clipboardData.items;
    if (!items) return;
    for (const it of items) {
      if (it.type && it.type.startsWith('image/')) {
        const file = it.getAsFile();
        if (!file) continue;
        const dataURL = await readImageFileToDataURL(file).catch(() => null);
        if (!dataURL) return;
        await setProfileFromDataURL(dataURL, false);
        break;
      }
    }
  });
}

async function initApp() {
  // Keep canvas backing store in sync with constants
  canvas.width = CANVAS_WIDTH;
  canvas.height = CANVAS_HEIGHT;

  await initImages();
  initControls();
  // Load persisted photo if present
  await loadPersistedPhotoIfAny();
  redrawMainCanvas();
}

document.addEventListener('DOMContentLoaded', initApp);