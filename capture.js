let video;
let videoWidth = 1;
let videoHeight = 1;

let camSize;
let camX, camY;

let extracted = [];
let memorySquares = [];
let hasCaptured = false;
let snapshotImg = null;

let retakeBtn, submitBtn, nameInput;

// ------------------------------------------------------------
// SETUP
// ------------------------------------------------------------
function setup() {
  createCanvas(windowWidth, windowHeight);
  textFont("Helvetica");

  // Real camera feed (NO forced ratio)
  video = createCapture(
    {
      video: {
        facingMode: "environment"
      }
    },
    () => {
      setTimeout(() => {
        videoWidth = video.width;
        videoHeight = video.height;
      }, 600);
    }
  );

  video.hide();

  computeCameraSquare();

  // ---------------- UI ----------------
  nameInput = createInput("");
  nameInput.attribute("placeholder", "Your name");
  styleInput(nameInput);

  retakeBtn = createButton("Retake");
  styleButton(retakeBtn);
  retakeBtn.mousePressed(retake);
  retakeBtn.hide();

  submitBtn = createButton("Submit");
  styleButton(submitBtn);
  submitBtn.mousePressed(submitPalette);
  submitBtn.hide();

  positionUI();

  // Mobile volume button
  window.addEventListener("keydown", (e) => {
    if (detectMobile()) {
      if (!hasCaptured && (e.key === "AudioVolumeDown" || e.key === "VolumeDown"))
        capturePalette();
    }
  });
}

// ------------------------------------------------------------
function detectMobile() {
  return /Android|iPhone|iPad|iPod|Samsung|Mobile/i.test(navigator.userAgent);
}

// ------------------------------------------------------------
function computeCameraSquare() {
  camSize = min(windowWidth, windowHeight) * 0.88;
  camX = (width - camSize) / 2;
  camY = (height - camSize) / 2;
}

// ------------------------------------------------------------
function draw() {
  background(10);

  computeCameraSquare();

  drawCameraFeed();
  drawMemorySquares();

  if (hasCaptured) drawPaletteStrip();
  else drawCaptureButton();

  drawInstructions();
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  positionUI();
}

// ------------------------------------------------------------
// CAMERA FEED — ORGANIC (NO STRETCHING)
// ------------------------------------------------------------
function drawCameraFeed() {
  let frame = hasCaptured && snapshotImg ? snapshotImg : video;

  let vidRatio = videoWidth / videoHeight;

  let drawW, drawH;

  // contain inside the square (like Instagram)
  if (vidRatio > 1) {
    drawH = camSize;
    drawW = camSize * vidRatio;
  } else {
    drawW = camSize;
    drawH = camSize / vidRatio;
  }

  let posX = camX + (camSize - drawW) / 2;
  let posY = camY + (camSize - drawH) / 2;

  image(frame, posX, posY, drawW, drawH);
}

// ------------------------------------------------------------
// UI STYLE
// ------------------------------------------------------------
function styleButton(btn) {
  btn.style("padding", "6px 14px");
  btn.style("border-radius", "8px");
  btn.style("background", "#4a4a4a");
  btn.style("color", "white");
  btn.style("border", "none");
  btn.style("font-size", "14px");
}

function styleInput(inp) {
  inp.style("padding", "6px 10px");
  inp.style("border-radius", "8px");
  inp.style("border", "1px solid #999");
  inp.style("font-size", "14px");
}

function positionUI() {
  let topY = camY - 70;
  if (topY < 20) topY = 20;

  nameInput.size(150);
  nameInput.position(width - 200, topY);

  retakeBtn.position(width - 200, topY + 40);
  submitBtn.position(width - 120, topY + 40);
}

// ------------------------------------------------------------
// CAPTURE BUTTON (BELOW CAMERA SQUARE)
// ------------------------------------------------------------
function drawCaptureButton() {
  let cx = width / 2;
  let cy = camY + camSize + 70;

  fill(255);
  noStroke();
  circle(cx, cy, 80);

  fill(230);
  circle(cx, cy, 40);

  this.captureCenter = { x: cx, y: cy, r: 80 };
}

function mousePressed() {
  if (!hasCaptured) {
    if (!this.captureCenter) return;
    let d = dist(mouseX, mouseY, captureCenter.x, captureCenter.y);
    if (d < captureCenter.r / 2) capturePalette();
  }
}

// ------------------------------------------------------------
// CAPTURE
// ------------------------------------------------------------
function capturePalette() {
  snapshotImg = video.get();
  hasCaptured = true;

  extracted = [];
  memorySquares = [];

  extractDistinctPalette();

  retakeBtn.show();
  submitBtn.show();
}

function retake() {
  hasCaptured = false;
  snapshotImg = null;
  extracted = [];
  memorySquares = [];
  retakeBtn.hide();
  submitBtn.hide();
}

// ------------------------------------------------------------
// ⭐ NEW: MAXIMAL COLOR DISTANCE PALETTE (6 DISTINCT COLORS)
// ------------------------------------------------------------
function extractDistinctPalette() {
  video.loadPixels();
  let px = video.pixels;

  let samples = [];

  const step = 8;
  for (let y = 0; y < video.height; y += step) {
    for (let x = 0; x < video.width; x += step) {
      let i = (y * video.width + x) * 4;
      let r = px[i], g = px[i + 1], b = px[i + 2];

      samples.push({
        x, y,
        rgb: [r, g, b],
        lab: rgbToLab(r, g, b)
      });
    }
  }

  // pick first = most saturated
  samples.sort((a, b) => colorSaturation(b.rgb) - colorSaturation(a.rgb));
  let chosen = [samples[0]];

  // pick next 5 = farthest from chosen
  while (chosen.length < 6) {
    let farthest = null;
    let maxDist = -1;

    for (let s of samples) {
      let d = minDistanceToChosen(s.lab, chosen);
      if (d > maxDist) {
        maxDist = d;
        farthest = s;
      }
    }

    chosen.push(farthest);
  }

  extracted = chosen.map(c => ({ col: c.rgb, x: c.x, y: c.y }));

  memorySquares = [];
  extracted.forEach(c => placeMemorySquare(c.x, c.y, c.col));
}

// ------------------------------------------------------------
// LAB + DISTANCE HELPERS
// ------------------------------------------------------------
function rgbToLab(r, g, b) {
  r /= 255; g /= 255; b /= 255;

  r = r > 0.04045 ? Math.pow((r + 0.055)/1.055, 2.4) : r/12.92;
  g = g > 0.04045 ? Math.pow((g + 0.055)/1.055, 2.4) : g/12.92;
  b = b > 0.04045 ? Math.pow((b + 0.055)/1.055, 2.4) : b/12.92;

  let X = (r*0.4124 + g*0.3576 + b*0.1805) / 0.95047;
  let Y = (r*0.2126 + g*0.7152 + b*0.0722);
  let Z = (r*0.0193 + g*0.1192 + b*0.9505) / 1.08883;

  function pivot(n) {
    return n > 0.008856 ? Math.pow(n, 1/3) : (7.787*n + 16/116);
  }

  let x = pivot(X), y = pivot(Y), z = pivot(Z);

  return [
    116 * y - 16,
    500 * (x - y),
    200 * (y - z)
  ];
}

function labDistance(a, b) {
  return sqrt(
    (a[0]-b[0])**2 +
    (a[1]-b[1])**2 +
    (a[2]-b[2])**2
  );
}

function minDistanceToChosen(lab, chosen) {
  let minD = Infinity;
  for (let c of chosen) {
    let d = labDistance(lab, c.lab);
    if (d < minD) minD = d;
  }
  return minD;
}

function colorSaturation(rgb) {
  let r = rgb[0], g = rgb[1], b = rgb[2];
  return (max(r, g, b) - min(r, g, b)) / 255;
}

// ------------------------------------------------------------
// MEMORY SQUARES ON CAMERA IMAGE
// ------------------------------------------------------------
function placeMemorySquare(px, py, col) {
  let sx = camX + px * (camSize / videoWidth);
  let sy = camY + py * (camSize / videoHeight);
  memorySquares.push({ x: sx, y: sy, col });
}

function drawMemorySquares() {
  rectMode(CENTER);
  for (let m of memorySquares) {
    fill(m.col);
    noStroke();
    rect(m.x, m.y, 22, 22, 6);
  }
}

// ------------------------------------------------------------
// PALETTE STRIP (INSIDE SQUARE)
// ------------------------------------------------------------
function drawPaletteStrip() {
  if (extracted.length === 0) return;

  let box = 50;
  let gap = 12;
  let totalW = extracted.length * box + (extracted.length - 1) * gap;
  let startX = camX + camSize/2 - totalW/2 + box/2;

  let y = camY + camSize - 140;
  let textY = y + box/2 + 6;

  extracted.forEach((c, i) => {
    let cx = startX + i*(box + gap);

    fill(c.col);
    noStroke();
    rectMode(CENTER);
    rect(cx, y, box, box, 8);

    fill(255);
    textSize(12);
    textAlign(CENTER, TOP);
    text(rgbToHex(c.col), cx, textY);
  });
}

function rgbToHex(c) {
  return "#" + hex(c[0], 2) + hex(c[1], 2) + hex(c[2], 2);
}

// ------------------------------------------------------------
// INSTRUCTIONS
// ------------------------------------------------------------
function drawInstructions() {
  fill(255);
  textSize(16);
  textAlign(LEFT, TOP);
  text(
    "• Tap to capture\n• Volume Down to capture\n• Enter name & submit",
    camX,
    camY - 80
  );
}

// ------------------------------------------------------------
// SAVE
// ------------------------------------------------------------
async function submitPalette() {
  let name = nameInput.value().trim();
  if (!name) return alert("Enter your name");

  let palette = {
    name,
    timestamp: new Date().toLocaleString(),
    colors: extracted.map(e => e.col)
  };

  await savePalette(palette);
  alert("Saved!");
  retake();
}
