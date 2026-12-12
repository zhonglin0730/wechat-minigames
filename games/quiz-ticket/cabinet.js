'use strict';

// A perforated ticket is the common physical object in the two playable routes.
const ink = '#173a36';
const dark = '#112d2c';
const mint = '#a4d7bd';
const paper = '#fff4d9';
const sand = '#ebd8ac';
const red = '#ff805b';
const gold = '#f6c95c';
const fontStack = '"Microsoft YaHei","PingFang SC","Noto Sans CJK SC",sans-serif';
const accents = { school: mint, venue: '#9cccc5', retail: gold, media: '#eeb2a3', device: '#afc7e4' };

function rect(c, x, y, w, h, color) {
  c.fillStyle = color;
  c.fillRect(x, y, w, h);
}
function polygon(c, points, color) {
  c.fillStyle = color;
  c.beginPath();
  c.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) c.lineTo(points[i][0], points[i][1]);
  c.closePath();
  c.fill();
}
function circle(c, x, y, r, color) {
  c.fillStyle = color;
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fill();
}
function round(c, x, y, w, h, r, color) {
  c.fillStyle = color;
  c.beginPath();
  c.moveTo(x+r, y);
  c.arcTo(x+w, y, x+w, y+h, r);
  c.arcTo(x+w, y+h, x, y+h, r);
  c.arcTo(x, y+h, x, y, r);
  c.arcTo(x, y, x+w, y, r);
  c.closePath();
  c.fill();
}
function stroke(c, points, color, size = 2) {
  c.strokeStyle = color;
  c.lineWidth = size;
  c.lineJoin = 'round';
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) c.lineTo(points[i][0], points[i][1]);
  c.stroke();
}
function font(c, size, weight) {
  c.font = (weight || 600) + ' ' + size + 'px ' + fontStack;
}
function textAt(c, value, x, y, size, color = ink, weight = 600) {
  font(c, size, weight);
  c.textBaseline = 'middle';
  c.fillStyle = color;
  c.fillText(String(value), x, y);
}
function lines(c, value, width) {
  const result = [];
  for (const paragraph of String(value || '').split('\n')) {
    let line = '';
    for (const ch of paragraph) {
      if (line && c.measureText(line + ch).width > width) {
        // Keep closing punctuation together with the preceding glyph.
        if (line.length>1 && '，。！？；：、）》」”'.includes(ch)) {
          result.push(line.slice(0,-1));
          line=line.slice(-1);
        } else {
          result.push(line);
          line='';
        }
      }
      line += ch;
    }
    result.push(line);
  }
  return result;
}
function fit(c, value, x, y, w, h, size, color = ink, weight = 600, vertical = 'center') {
  if (!value || h <= 0 || w <= 0) return;
  let rows, leading;
  do {
    font(c, size, weight);
    rows = lines(c, value, w);
    leading = size * 1.34;
    if (rows.length * leading <= h || size <= 9) break;
    size -= 0.5;
  } while (size >= 8);
  const top = vertical === 'center' ? Math.max(0, (h - leading * rows.length) / 2) : 0;
  for (let i = 0; i < rows.length; i++) {
    textAt(c, rows[i], x, y + top + (i + 0.5) * leading, size, color, weight);
  }
}
function arrow(c, x, y, color) {
  stroke(c, [[x-5,y-5],[x,y],[x-5,y+5]], color, 2.4);
}
function dashed(c, x, y, w, color) {
  for (let p = x; p < x + w; p += 9) rect(c, p, y, Math.min(5,x+w-p), 1, color);
}
function star(c, x, y, radius, color) {
  polygon(c, [[x,y-radius],[x+radius*.26,y-radius*.25],[x+radius,y],[x+radius*.26,y+radius*.25],
    [x,y+radius],[x-radius*.26,y+radius*.25],[x-radius,y],[x-radius*.26,y-radius*.25]], color);
}
function ticket(c, x, y, w, h, fill, bg, seam) {
  round(c,x,y+3,w,h,4,'#0e2725');
  round(c,x,y,w,h,4,fill);
  if (seam > 0) {
    dashed(c,x+9,y+seam,w-18,'#879a80');
    circle(c,x,y+seam,5,bg);
    circle(c,x+w,y+seam,5,bg);
  }
}

// Ink-and-paper mascot, with the serrated hem and registration holes of a ticket.
function runner(c, x, y, scale, angle = -0.13) {
  c.save();
  c.translate(x,y);
  c.scale(scale,scale);
  c.rotate(angle);
  stroke(c, [[-25,65],[-40,84],[-63,78]], ink, 8);
  stroke(c, [[15,66],[26,82],[16,96]], ink, 8);
  round(c,-78,70,25,13,6,ink);
  round(c,9,91,29,12,5,ink);
  stroke(c, [[-40,18],[-58,24],[-66,14]], ink, 7);
  circle(c,-67,12,7,paper);
  stroke(c, [[41,17],[60,4],[57,-12]], ink, 7);
  circle(c,57,-15,7,paper);
  const shape = [[-40,-45],[35,-45],[35,-31],[42,-27],[42,63],[33,70],[25,64],[17,71],[8,65],[0,72],[-9,65],[-18,71],[-27,64],[-36,69],[-43,61],[-43,-27],[-37,-31]];
  polygon(c, shape.map(([a,b])=>[a+3,b+3]),ink);
  polygon(c, shape,paper);
  rect(c,-37,-38,68,9,red);
  for(let i=0;i<5;i++) circle(c,-29+i*13,52,2.5,'#9da58a');
  round(c,-27,-10,11,21,5,ink);
  round(c,5,-13,11,21,5,ink);
  rect(c,-24,-6,3,5,paper);
  rect(c,8,-9,3,5,paper);
  stroke(c,[[-8,15],[-2,19],[6,16]],ink,3);
  round(c,-36,13,13,5,2,red);
  round(c,19,9,13,5,2,red);
  rect(c,-33,33,66,3,'#8f9f88');
  rect(c,-32,39,27,2,'#8f9f88');
  polygon(c,[[-39,-44],[-34,-56],[-24,-64],[6,-64],[19,-57],[26,-45],[50,-44],[46,-37],[-45,-37]],ink);
  polygon(c,[[-37,-46],[-32,-55],[-22,-60],[4,-60],[16,-54],[21,-45]],red);
  rect(c,-14,-58,5,11,gold);
  c.restore();
}
function building(c,x,y,w,h,fill,window) {
  rect(c,x,y-h,w,h,fill);
  for(let a=x+5;a<x+w-3;a+=12) for(let b=y-h+6;b<y-4;b+=14) rect(c,a,b,4,6,window);
}
function street(c, x, y, w, h, visual) {
  const accent = accents[visual] || mint;
  c.save();
  c.translate(x,y);
  c.scale(w / 340,h / 175);
  c.beginPath(); c.rect(0,0,340,175); c.clip();
  rect(c,0,0,340,175,accent);
  circle(c,262,52,63,'#fff1cb');
  for(let i=0;i<4;i++) rect(c,10+i*9,17+i*4,47-i*6,2,'#708d78');
  polygon(c,[[0,125],[48,84],[76,98],[133,66],[174,106],[219,87],[266,116],[307,98],[340,105],[340,175],[0,175]],'#77a28d');
  building(c,0,155,48,34,'#648b7a','#a6bc96');
  building(c,53,155,36,43,'#648b7a','#a6bc96');
  building(c,276,155,29,55,'#648b7a','#a6bc96');
  building(c,312,155,33,38,'#648b7a','#a6bc96');
  if (visual === 'school') {
    rect(c,16,106,99,45,paper);
    polygon(c,[[8,106],[68,70],[125,106]],ink);
    polygon(c,[[13,102],[68,72],[119,102]],red);
    rect(c,56,117,20,34,ink);
    for(const wx of [25,42,82,99]) rect(c,wx,114,8,14,'#458276');
    circle(c,68,94,8,paper);
    stroke(c,[[68,89],[68,94],[72,95]],ink,1.7);
    rect(c,65,55,2,17,ink);
    polygon(c,[[67,55],[83,59],[67,63]],red);
  } else if (visual === 'retail') {
    rect(c,17,101,105,51,paper);
    rect(c,23,111,57,26,ink);
    rect(c,86,110,26,42,'#659682');
    for(let i=0;i<7;i++) polygon(c,[[20+i*14,89],[34+i*14,89],[39+i*14,107],[16+i*14,107]],i%2?paper:red);
    for(let i=0;i<5;i++) rect(c,28+i*9,123-i%2*3,6,12+i%2*3,gold);
  } else if (visual === 'media') {
    c.save(); c.translate(15,78); c.rotate(-0.08);
    rect(c,5,3,102,75,ink); rect(c,0,0,102,75,paper);
    rect(c,8,9,86,11,ink); rect(c,8,26,33,31,red);
    for(let i=0;i<5;i++) rect(c,46,26+i*7,46-i%2*9,3,'#658a77');
    rect(c,8,62,82,3,'#658a77'); c.restore();
  } else {
    for(let i=0;i<3;i++) {
      const gx=15+34*i;
      polygon(c,[[gx,114],[gx+13,104],[gx+29,109],[gx+29,149],[gx,149]],ink);
      polygon(c,[[gx+3,115],[gx+14,108],[gx+25,111],[gx+14,120]],mint);
      rect(c,gx+9,128,10,4,i===1?red:gold);
    }
  }
  rect(c,0,150,340,25,ink);
  for(let i=0;i<7;i++) polygon(c,[[i*58+8,164],[i*58+33,164],[i*58+39,160],[i*58+14,160]],'#4d7764');
  runner(c,220,75,.85);
  star(c,173,46,8,paper); star(c,301,74,6,gold); star(c,280,22,4,ink);
  c.restore();
}

function certificate(c,x,y,w,h,color) {
  c.save();
  c.translate(x,y);
  c.beginPath(); c.rect(0,0,w,h); c.clip();
  rect(c,0,0,w,h,color);
  for(let i=-8;i<20;i++) {
    stroke(c,[[i*28,0],[i*28+80,h]],'#83a78f',1);
  }
  const s=Math.min(1,h/107);
  c.translate(w/2,h/2-2); c.scale(s,s);
  polygon(c,[[-26,15],[-14,18],[-19,49],[-28,41],[-37,45]],red);
  polygon(c,[[12,18],[25,14],[38,44],[28,41],[21,50]],red);
  const rosette=[];
  for(let i=0;i<32;i++) {
    const a=i*Math.PI/16, r=i%2?32:37;
    rosette.push([Math.cos(a)*r,Math.sin(a)*r-5]);
  }
  polygon(c,rosette,ink);
  circle(c,0,-5,29,gold); circle(c,0,-5,24,paper);
  stroke(c,[[-12,-4],[-4,4],[13,-14]],ink,5);
  for(const side of [-1,1]) {
    stroke(c,[[side*41,23],[side*65,12],[side*79,-12]],ink,2);
    for(let i=0;i<4;i++){
      const px=side*(47+i*8),py=18-i*8;
      polygon(c,[[px,py],[px+side*12,py+1],[px+side*16,py-4],[px+side*5,py-3]],ink);
    }
  }
  c.restore();
}

function questionStock(c, x,y,w,h,visual) {
  const color = accents[visual] || mint;
  ticket(c,x,y,w,h,paper,ink,14);
  if (visual === 'retail') {
    for(let i=0;i<14;i++) rect(c,x+w-80+i*4,y+4,i%3===0?2.5:1,7,ink);
    for(let i=0;i<w-10;i+=10) polygon(c,[[x+i+2,y+h],[x+i+7,y+h-4],[x+i+12,y+h]],ink);
  } else if (visual === 'media') {
    for(let i=0;i<3;i++) rect(c,x+9+i*18,y+5,14,4,ink);
    rect(c,x+10,y+h-7,w-20,1,'#b6ab8e');
    rect(c,x+10,y+h-4,w-20,1,'#b6ab8e');
  } else if(visual === 'device' || visual === 'venue') {
    for(let i=0;i<5;i++) round(c,x+12+i*9,y+4,5,5,1,i<4?'#6c9687':red);
    for(let i=0;i<5;i++) rect(c,x+w-51+i*7,y+h-8,3,4,'#8ba294');
  } else {
    for(let i=0;i<6;i++) circle(c,x+13+i*12,y+7,2,'#bdc1a3');
    rect(c,x+w-56,y+4,35,6,color);
  }
}

// Keep the supplied material and the question on separate lines of the same
// sheet. We measure both blocks so a long quotation can borrow spare height.
function materialQuestion(c, x,y,w,h,visual,source,prompt) {
  const news = visual==='media';
  const innerX=x+16, innerW=w-32;
  const sourceX=innerX+(news?11:0), sourceW=innerW-(news?11:0);
  const contentH=h-57;
  let material=source.text;
  if (!news) {
    // Printed receipts put two independently priced products on separate rows.
    material=material.split('\n').flatMap(row=>{
      const cells=row.split('　');
      return cells.length>1 && cells.every(cell=>/\d+(?:\.\d+)?元/.test(cell))?cells:[row];
    }).join('\n');
  }
  let sourceSize=18, promptSize=20, sourceH, promptH;
  do {
    font(c,sourceSize,news?650:600);
    sourceH = lines(c,material,sourceW).length*sourceSize*1.34;
    font(c,promptSize,800);
    promptH = lines(c,prompt,innerW).length*promptSize*1.34;
    if (sourceH+promptH<=contentH || sourceSize<=10) break;
    sourceSize-=0.5;
    promptSize-=0.5;
  } while (true);
  const extra=Math.max(0,contentH-sourceH-promptH);
  const materialY=y+38, dividerY=materialY+sourceH+extra*.55+4;
  if(news) {
    rect(c,innerX,materialY+1,3,sourceH,red);
    rect(c,innerX,y+32,innerW,1,ink);
  }
  fit(c,source.label,innerX,y+15,innerW,18,13,'#315b4d',800);
  if(news) fit(c,material,sourceX,materialY,sourceW,sourceH,sourceSize,ink,650,'top');
  else {
    font(c,sourceSize,600);
    lines(c,material,sourceW).forEach((row,i)=>{
      const center=materialY+(i+.5)*sourceSize*1.34;
      const item=row.match(/^(.+?)[\s：]+([￥¥]\d+(?:\.\d+)?|\d+(?:\.\d+)?元)$/);
      if(item) {
        textAt(c,item[1],sourceX,center,sourceSize,ink,600);
        const amountW=c.measureText(item[2]).width;
        textAt(c,item[2],sourceX+sourceW-amountW,center,sourceSize,ink,600);
      } else textAt(c,row,sourceX,center,sourceSize,ink,600);
    });
  }
  dashed(c,innerX,dividerY,innerW,'#9a977c');
  fit(c,prompt,innerX,dividerY+4,innerW,Math.max(promptH,h-(dividerY-y)-13),promptSize,ink,800);
}

function crossedLeads(c,x,y) {
  for(const dx of [0,99]) {
    round(c,x+dx,y,23,29,3,ink);
    rect(c,x+dx+4,y+4,15,9,mint);
    rect(c,x+dx+5,y+19,12,3,paper);
  }
  stroke(c,[[x+23,y+7],[x+42,y+7],[x+80,y+22],[x+99,y+22]],ink,2);
  const other=[[x+23,y+22],[x+42,y+22],[x+80,y+7],[x+99,y+7]];
  stroke(c,other,paper,6);
  stroke(c,other,ink,2);
}

function draw(c, W, H, model, elapsedMs = 0) {
  if (!(W > 0 && H > 0) || !model) return [];
  c.save();
  rect(c,0,0,W,H,dark);
  // Clip to the cabinet face on tablets and landscape desktop windows.
  const inset = Math.max(0, Number(model.safeTop)||0);
  const available = Math.max(1,H-inset);
  const scale = Math.min(W/390,available/695,1.5);
  const height = Math.min(available/scale,850);
  const left = (W-390*scale)/2;
  const top = inset+(available-height*scale)/2;
  if (left > 12) {
    for(let x=left%20-20; x<W; x+=20) for(let y=12; y<H; y+=20) rect(c,x,y,1.5,1.5,'#244542');
    rect(c,left-7,top,4,height*scale,'#3b6459');
    rect(c,left+390*scale+3,top,4,height*scale,'#3b6459');
  }
  c.translate(left,top); c.scale(scale,scale);
  c.beginPath(); c.rect(0,0,390,height); c.clip();
  rect(c,0,0,390,height,ink);
  const hits = [];
  function hit(id,x,y,w,h) {hits.push({id,x:left+x*scale,y:top+y*scale,w:w*scale,h:h*scale});}
  const actions = model.actions || [];
  const accent = accents[model.visual] || mint;
  const home = model.type === 'home';
  const invitation = model.type === 'invitation';
  const quiz = model.type === 'quiz' || model.type === 'feedback' || invitation;
  const feedback = model.type === 'feedback';
  const footerH = model.footer ? 35 : 15;
  const bottom = height - footerH - 12;
  const tone = '#abc5b5';
  function button(a, index, y, h) {
    const x=22, w=346;
    const main = a.tone === 'primary' || (index===0 && !model.equalActions);
    const color = main ? red : paper;
    round(c,x,y+3,w,h,6,'#0d2827');
    round(c,x,y,w,h,6,color);
    const marker = main ? ink : '#56796c';
    rect(c,x+11,y+10,3,h-20,marker);
    const lower = a.detail ? Math.min(28,h*.37) : 0;
    fit(c,a.label,x+25,y+3,w-64,h-6-lower,main?20:18,ink,800);
    if(a.detail) fit(c,a.detail,x+25,y+h-lower-4,w-64,lower,13,'#36574c',500);
    arrow(c,x+w-17,y+h/2,ink);
    hit(a.id,x,y,w,h+2);
  }
  if (!home && !invitation) {
    round(c,16,12,40,32,6,'#2c5148');
    stroke(c,[[38,21],[31,28],[38,35]],paper,2.8);
    hit('home',9,5,54,46);
  }
  if (!invitation) fit(c,model.kicker,home?23:65,9,home?278:258,37,13,tone,700);
  if (!home && !invitation) for(let i=0;i<4;i++) rect(c,329+i*10,25,5,5,i<3?accent:red);
  if (!quiz) {
    const n = actions.length;
    const gap = 8;
    const h = home ? Math.min(76,Math.max(50,(bottom-277-(n-1)*gap)/Math.max(n,1))) :
      Math.min(71,Math.max(48,(bottom-245-(n-1)*gap)/Math.max(n,1)));
    const actionsY = bottom - n*h - Math.max(0,n-1)*gap;
    const cardY=home&&!model.kicker?22:54, cardH=actionsY-16-cardY;
    const titleH = home ? 77 : 64;
    const bodyLines = model.body ? Math.min(4,Math.max(1,Math.ceil(String(model.body).length / 21))) : 0;
    const bodyH = bodyLines ? Math.min(100,bodyLines*19+13) : 7;
    const artH = Math.min(home?270:231,Math.max(0,cardH-titleH-bodyH-32));
    ticket(c,18,cardY,354,cardH,paper,ink,cardH-13);
    if(artH>=29) {
      if(model.type==='result' && !/再试|未过/.test(model.title)) certificate(c,25,cardY+7,340,artH,accent);
      else street(c,25,cardY+7,340,artH,model.visual||'school');
    }
    const spare = Math.max(0,cardH-artH-titleH-bodyH-32);
    const textY = cardY+artH+10+(home?0:spare*.4);
    const titleSize = home?62:32;
    const headingH=home&&!model.body?cardH-artH-40:titleH;
    fit(c,model.title,35,textY,321,headingH,titleSize,ink,900);
    if(home && !model.body) {
      const by=cardY+cardH-26;
      for(let i=0;i<21;i++) rect(c,36+i*4,by-3,i%3===0?2.5:1,9,ink);
      for(let i=0;i<4;i++) circle(c,315+i*10,by+1,3,[red,gold,mint,'#aebdd6'][i]);
    }
    fit(c,model.body,36,textY+titleH,318,Math.max(0,cardY+cardH-17-textY-titleH),16,'#36594f',550,'top');
    actions.forEach((a,i)=>button(a,i,actionsY+i*(h+gap),h));
  } else {
    const p=model.progress || {};
    const w=346, x=22;
    const titleText=model.question || model.body || model.title || '';
    const qY=invitation?146:84;
    const qH=model.source?Math.min(259,(height-695)*.52+186):Math.min(213,(height-695)*.52+152);
    const items = model.options || [];
    const optionY=qY+qH+15;
    const toolH = 48, explanationH=invitation?10:72, gap=7;
    const optH=Math.min(71,(bottom-optionY-explanationH-toolH-18-(items.length-1)*gap)/Math.max(1,items.length));
    const actY=bottom-toolH;
    if(invitation) {
      ticket(c,x,17,w,90,paper,ink,78);
      certificate(c,x+6,22,81,66,accent);
      fit(c,model.title,x+99,23,w-111,39,27,ink,900);
      fit(c,model.kicker,x+99,61,w-110,25,14,'#3d6659');
      fit(c,model.invitationLabel,x+1,111,w-2,31,17,paper,800);
    } else {
      fit(c,'第 '+(p.at || 1)+' / '+(p.total || items.length)+' 题',23,48,151,28,17,paper,800);
      fit(c,p.points?'已得 '+p.score+' 分':'答对 '+(p.score || 0)+' 题',244,49,118,26,15,accent);
    }
    if (!invitation && model.streak >= 2) {
      const chain=model.streak+' 连对';
      const pop=feedback?Math.max(0,1-elapsedMs/210):0;
      round(c,146-pop*2,49-pop,72+pop*4,23+pop*2,4,gold);
      fit(c,chain,155,49,58,23,14+pop,ink,800);
    }
    questionStock(c,x,qY,w,qH,model.visual);
    if(model.source) {
      materialQuestion(c,x,qY,w,qH,model.visual,model.source,titleText);
    } else if(invitation && model.visual==='device') {
      crossedLeads(c,x+(w-122)/2,qY+23);
      fit(c,titleText,x+17,qY+58,w-34,qH-69,21,ink,800);
    } else fit(c,titleText,x+17,qY+24,w-34,qH-37,23,ink,800);
    const keyColors = [red,gold,mint,'#bfc9e2'];
    items.forEach((value,i)=>{
      const oy=optionY+i*(optH+gap);
      const correct = feedback && i === model.answer;
      const wrong = feedback && i === model.picked && !correct;
      const hidden = (model.hidden || []).includes(i);
      const base = hidden?'#36584f':correct?'#a7e1aa':wrong?'#f9ac96':paper;
      round(c,x,oy+3,w,optH,6,'#102d29');
      round(c,x,oy,w,optH,6,base);
      const badge = Math.min(33,optH-12);
      round(c,x+8,oy+(optH-badge)/2,badge,badge,4,hidden?'#46685d':keyColors[i]);
      const marker = correct?'✓':wrong?'×':String.fromCharCode(65+i);
      textAt(c,marker,x+8+badge*.28,oy+optH/2,19,hidden?'#a4b5a7':ink,800);
      fit(c,hidden?'已排除':value,x+badge+19,oy+2,w-badge-30,optH-4,17,hidden?'#b5c7bc':ink,700);
      if (correct && model.picked===i && elapsedMs>=0 && elapsedMs<330) {
        const phase=elapsedMs/330;
        c.save(); c.globalAlpha=1-phase;
        star(c,x+w-12-phase*11,oy+10-phase*6,3+phase*3,ink);
        star(c,x+w-5-phase*6,oy+19-phase*5,2+phase*2,paper);
        c.restore();
      }
      if(!hidden&&!feedback) hit('opt'+i,x,oy,w,optH+2);
    });
    const hintY=optionY+items.length*(optH+gap)+5;
    const hintSpace = actY-hintY-5;
    if(feedback) {
      const isRight=model.picked===model.answer;
      const inColor=isRight?mint:'#ffad8e';
      const pulse = Math.max(0,1-Math.max(0,elapsedMs)/270);
      rect(c,x,hintY,4,hintSpace,inColor);
      if(pulse) rect(c,x+5,hintY,Math.min(30,30*pulse),2,inColor);
      fit(c,isRight?'答对了':'正确答案 '+String.fromCharCode(65+model.answer),x+13,hintY,w-25,23,16,inColor,800);
      fit(c,model.explanation,x+13,hintY+24,w-22,hintSpace-24,15,paper,550,'top');
    }
    if(feedback && actions.length===2 && actions[0].preview){
      const lead=actions[0], visitW=w-100;
      round(c,x,actY,visitW,toolH,5,paper);
      fit(c,lead.label,x+12,actY+2,visitW-24,23,17,ink,800);
      fit(c,lead.detail,x+12,actY+25,visitW-24,21,13,'#36594f',600);
      hit(lead.id,x,actY,visitW,toolH);
      const stopX=x+visitW+8, stopW=w-visitW-8;
      round(c,stopX,actY,stopW,toolH,5,'#305a4e');
      fit(c,actions[1].label,stopX+12,actY,stopW-24,toolH,15,paper);
      hit(actions[1].id,stopX,actY,stopW,toolH);
    }else if(feedback && actions.length===1) button(actions[0],0,actY,toolH);
    else if(actions.length) {
      const aw=(w-(actions.length-1)*8)/actions.length;
      actions.forEach((a,i)=>{
        const ax=x+i*(aw+8);
        const confirm=a.label.startsWith('确认');
        round(c,ax,actY,aw,toolH,5,confirm?gold:'#305a4e');
        fit(c,a.label,ax+13,actY,aw-24,toolH,15,confirm?ink:paper);
        hit(a.id,ax,actY,aw,toolH);
      });
    }
  }
  if(model.footer) fit(c,model.footer,22,height-footerH-3,346,footerH-1,12,tone,500);
  c.restore();
  return hits;
}

module.exports = { draw };
