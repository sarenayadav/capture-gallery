let palettes = [];
let clearBtn, saveBtn;
let hoverInfo = null;

async function setup() {
  createCanvas(windowWidth, windowHeight);
  textFont("Helvetica");

  palettes = await loadPalettes();

  clearBtn = createButton("Clear Gallery");
  clearBtn.position(20, 20);
  clearBtn.mousePressed(async () => {
    await clearPalettes();
    palettes = [];
  });

  saveBtn = createButton("Download Art");
  saveBtn.position(150, 20);
  saveBtn.mousePressed(()=>saveCanvas("palette_art","png"));
}

function windowResized() {
  resizeCanvas(windowWidth,windowHeight);
}

function draw() {
  background(240);
  hoverInfo = null;

  if (palettes.length===0) {
    fill(0); textSize(24); textAlign(CENTER,CENTER);
    text("No palettes yet.", width/2, height/2);
    return;
  }

  drawUnifiedColors();
  drawTooltip();
}

function drawUnifiedColors() {
  let block=40;
  let x=0, y=80;

  for (let p of palettes) {
    for (let c of p.colors) {
      fill(c); noStroke();
      rect(x, y, block, block);

      if (mouseX>x && mouseX<x+block && mouseY>y && mouseY<y+block) {
        hoverInfo = { x:mouseX, y:mouseY, name:p.name, time:p.timestamp };
      }

      x += block;
      if (x+block>width) { x=0; y+=block; }
    }
  }
}

function drawTooltip(){
  if (!hoverInfo) return;

  let pad=10, w=220, h=60;
  fill(0,180); rect(hoverInfo.x+10, hoverInfo.y+10, w,h,8);

  fill(255); textAlign(LEFT,TOP); textSize(14);
  text("Name: "+hoverInfo.name, hoverInfo.x+20, hoverInfo.y+20);
  text("Time: "+hoverInfo.time, hoverInfo.x+20, hoverInfo.y+40);
}
