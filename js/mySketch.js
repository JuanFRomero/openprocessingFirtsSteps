let bands = [];
let step = 12;
let bandCount = 6;
const palette = {
  skyTop: [236, 236, 236],
  skyBottom: [178, 178, 178],
  sun: [232, 78, 52],
  outline: [32, 32, 32],
  foam: [248, 248, 248],
  foamShade: [208, 208, 208]
};

function setup() {
  createCanvas(windowWidth, windowHeight);
  buildBands();
}

function draw() {
  drawBackground();

  for (let band of bands) {
    updateBand(band);
  }

  for (let band of bands) {
    drawBandBody(band);
  }

  drawShip();
}

function drawBackground() {
  for (let y = 0; y < height; y += 3) {
    const t = y / max(1, height);
    const r = lerp(palette.skyTop[0], palette.skyBottom[0], t);
    const g = lerp(palette.skyTop[1], palette.skyBottom[1], t);
    const b = lerp(palette.skyTop[2], palette.skyBottom[2], t);
    stroke(r, g, b);
    line(0, y, width, y);
  }

  noStroke();
  fill(palette.sun[0], palette.sun[1], palette.sun[2], 235);
  circle(width * 0.79, height * 0.2, min(width, height) * 0.22);
}

function buildBands() {
  bands = [];
  step = max(10, floor(width / 120));

  for (let i = 0; i < bandCount; i++) {
    let t = i / max(1, bandCount - 1);

    bands.push({
      points: [],
      baseY: map(i, 0, bandCount - 1, height * 0.02, height * 0.94),

      // Olas más grandes
      amplitude: lerp(height * 0.035, height * 0.11, t),

      // Menos apretadas horizontalmente
      frequency: lerp(0.008, 0.015, t),

      // Movimiento suave
      speed: lerp(0.014, 0.034, t),

      // Más separación entre picos
      peakSpacing: lerp(320, 170, t),

      // Rompimiento más visible
      liftStrength: lerp(height * 0.035, height * 0.095, t),

      // Empuje lateral un poco más fuerte
      sideStrength: lerp(6, 18, t),

      noiseScaleX: lerp(0.004, 0.008, t),
      noiseScaleT: lerp(0.006, 0.010, t),

      fillColor: [
        lerp(165, 52, t),
        lerp(165, 52, t),
        lerp(165, 52, t),
        lerp(160, 245, t)
      ],

      innerColor: [
        lerp(95, 28, t),
        lerp(95, 28, t),
        lerp(95, 28, t),
        lerp(110, 210, t)
      ],

      strokeColor: [palette.outline[0], palette.outline[1], palette.outline[2], 220],

      phaseOffset: random(1000),
      breakDrift: random(1000),
      foamChance: lerp(0.16, 0.34, t)
    });
  }
}

function updateBand(band) {
  band.points = [];

  for (let x = -step; x <= width + step; x += step) {
    let phase = x * band.frequency + frameCount * band.speed + band.phaseOffset;

    let y =
      band.baseY +
      sin(phase) * band.amplitude +
      map(
        noise(x * band.noiseScaleX, frameCount * band.noiseScaleT + band.phaseOffset),
        0,
        1,
        -12,
        12
      );

    let breakFactor = getRepeatingBreakFactor(x, band);

    let lift = breakFactor * band.liftStrength;
    let sideOffset =
      breakFactor *
      sin(frameCount * 0.05 + x * 0.012 + band.breakDrift) *
      band.sideStrength;

    band.points.push({
      x: x + sideOffset,
      y: y - lift,
      breakFactor: breakFactor,
      bodyY: y
    });
  }
}

function getRepeatingBreakFactor(x, band) {
  let cycle = TWO_PI / band.peakSpacing;
  let drift = frameCount * 0.008 + band.breakDrift;

  let v = sin(x * cycle + drift);
  v = max(0, v);

  // Picos más anchos y menos puntiagudos
  return pow(v, 3.2);
}

function drawBandBody(band) {
  noStroke();
  fill(
    band.fillColor[0],
    band.fillColor[1],
    band.fillColor[2],
    band.fillColor[3]
  );

  beginShape();
  curveVertex(-60, height + 60);
  curveVertex(-60, height + 60);

  for (let p of band.points) {
    curveVertex(p.x, p.y);
  }

  curveVertex(width + 60, height + 60);
  curveVertex(width + 60, height + 60);
  endShape(CLOSE);

  drawBandInnerShadow(band);
  drawBandTexture(band);
  drawBandOutline(band);
  drawBandFoam(band);
}

function drawBandInnerShadow(band) {
  noStroke();
  fill(
    band.innerColor[0],
    band.innerColor[1],
    band.innerColor[2],
    band.innerColor[3]
  );

  beginShape();
  curveVertex(-60, height + 60);
  curveVertex(-60, height + 60);

  for (let p of band.points) {
    const curlDip = p.breakFactor * height * 0.06;
    curveVertex(p.x - p.breakFactor * 12, p.y + curlDip + (p.bodyY - p.y) * 0.5);
  }

  curveVertex(width + 60, height + 60);
  curveVertex(width + 60, height + 60);
  endShape(CLOSE);
}

function drawBandTexture(band) {
  noFill();
  stroke(206, 235, 248, 120);
  strokeWeight(2);

  for (let lineIndex = 0; lineIndex < 5; lineIndex++) {
    beginShape();
    for (let p of band.points) {
      const offset = lineIndex * 9 + p.breakFactor * 10;
      curveVertex(p.x - lineIndex * 4, p.y + offset + (p.bodyY - p.y) * 0.35);
    }
    endShape();
  }
}

function drawBandOutline(band) {
  noFill();
  stroke(
    band.strokeColor[0],
    band.strokeColor[1],
    band.strokeColor[2],
    band.strokeColor[3]
  );
  strokeWeight(2.2);

  beginShape();
  for (let p of band.points) {
    curveVertex(p.x, p.y);
  }
  endShape();
}

function drawBandFoam(band) {
  noStroke();

  for (let i = 0; i < band.points.length; i++) {
    const p = band.points[i];
    if (p.breakFactor < band.foamChance) {
      continue;
    }

    const foamSize = map(p.breakFactor, band.foamChance, 1, 8, 26);
    fill(palette.foam[0], palette.foam[1], palette.foam[2], 235);
    ellipse(p.x, p.y - 3, foamSize, foamSize * 0.44);

    fill(palette.foamShade[0], palette.foamShade[1], palette.foamShade[2], 160);
    ellipse(p.x + foamSize * 0.12, p.y + 1, foamSize * 0.58, foamSize * 0.24);

    drawFoamClaw(p.x - foamSize * 0.1, p.y - foamSize * 0.18, foamSize * 0.36, -0.4);
    drawFoamClaw(p.x + foamSize * 0.18, p.y - foamSize * 0.12, foamSize * 0.28, 0.25);
  }
}

function drawFoamClaw(x, y, size, angle) {
  push();
  translate(x, y);
  rotate(angle);

  fill(palette.foam[0], palette.foam[1], palette.foam[2], 245);
  stroke(palette.outline[0], palette.outline[1], palette.outline[2], 170);
  strokeWeight(1.2);
  beginShape();
  vertex(-size * 0.7, size * 0.15);
  bezierVertex(-size * 0.45, -size * 0.2, -size * 0.15, -size * 0.52, 0, -size * 0.62);
  bezierVertex(size * 0.12, -size * 0.48, size * 0.28, -size * 0.16, size * 0.42, size * 0.1);
  bezierVertex(size * 0.16, 0, -size * 0.12, 0, -size * 0.7, size * 0.15);
  endShape(CLOSE);
  pop();
}

function drawShip() {
  const shipX = width * 0.72;
  const shipY = getWaveYAtX(bands[min(3, bands.length - 1)], shipX) - height * 0.035;
  const bob = sin(frameCount * 0.035) * height * 0.006;
  const tilt = sin(frameCount * 0.028) * 0.045;
  const hullW = width * 0.12;
  const hullH = height * 0.024;

  push();
  translate(shipX, shipY + bob);
  rotate(tilt);

  stroke(palette.outline[0], palette.outline[1], palette.outline[2], 180);
  strokeWeight(1.5);
  fill(96, 58, 33);
  beginShape();
  vertex(-hullW * 0.5, 0);
  vertex(hullW * 0.36, 0);
  vertex(hullW * 0.48, hullH * 0.34);
  vertex(hullW * 0.2, hullH);
  vertex(-hullW * 0.42, hullH);
  vertex(-hullW * 0.56, hullH * 0.34);
  endShape(CLOSE);

  noStroke();
  fill(120, 76, 45);
  rect(-hullW * 0.16, -hullH * 0.26, hullW * 0.34, hullH * 0.2, hullH * 0.04);

  stroke(palette.outline[0], palette.outline[1], palette.outline[2], 180);
  strokeWeight(2);
  line(0, -hullH * 0.24, 0, -height * 0.09);

  noStroke();
  fill(palette.foam[0], palette.foam[1], palette.foam[2], 235);
  triangle(0, -height * 0.09, 0, -hullH * 0.16, hullW * 0.24, -height * 0.05);

  fill(255, 255, 255, 110);
  ellipse(0, hullH * 1.05, hullW * 0.9, hullH * 0.42);

  pop();
}

function getWaveYAtX(band, xTarget) {
  if (!band || !band.points || band.points.length === 0) {
    return height * 0.6;
  }

  let closest = band.points[0];
  let bestDist = abs(xTarget - closest.x);

  for (let i = 1; i < band.points.length; i++) {
    const dist = abs(xTarget - band.points[i].x);
    if (dist < bestDist) {
      bestDist = dist;
      closest = band.points[i];
    }
  }

  return closest.y;
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  buildBands();
}
