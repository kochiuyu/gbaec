import * as THREE from 'three';

// University Station, April 2025. Entrance A has a white, single-line
// lightbox. Signs under the canopies use dark panels with stacked languages.
const MING = '"Songti TC", "Noto Serif CJK HK", "PMingLiU", serif';
const SANS = 'Arial, "PingFang HK", "Noto Sans CJK HK", "Microsoft JhengHei", sans-serif';
const WHITE = '#fafcff';
const INK = '#202534';
const HEIGHT = 160;

function sign(width, draw, background = INK) {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, width, HEIGHT);
  ctx.textBaseline = 'middle';
  draw(ctx);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

function icon(ctx, colour, path) {
  ctx.fillStyle = colour;
  ctx.fill(new Path2D(path));
}

function stationName(ctx) {
  ctx.fillStyle = '#a42142';
  ctx.beginPath();
  ctx.ellipse(85, 80, 52, 46, 0, 0, 2 * Math.PI);
  ctx.fill();
  icon(ctx, WHITE, 'M80 49H90V68Q102 65 102 51H112Q112 74 90 78V82Q112 86 112 109H102Q102 95 90 92V111H80V92Q68 95 68 109H58Q58 86 80 82V78Q58 74 58 51H68Q68 65 80 68Z');
  ctx.fillStyle = INK;
  ctx.font = `700 82px ${MING}`;
  ctx.fillText('大學站', 159, 80, 245);
  ctx.font = `600 52px ${SANS}`;
  ctx.fillText('University Station', 423, 89, 445);
}

function legend(ctx, x, width, zh, en) {
  ctx.fillStyle = WHITE;
  ctx.font = `700 59px ${MING}`;
  ctx.fillText(zh, x, 51, width);
  ctx.font = `600 36px ${SANS}`;
  ctx.fillText(en, x, 119, width);
}

function arrow(ctx, colour = WHITE) {
  icon(ctx, colour, 'M78 29L42 65V88L69 61V131H87V61L114 88V65Z');
}

function loWu(ctx) {
  // Separate lane indicators over the up and down escalators.
  arrow(ctx, '#65dc78');
  ctx.fillStyle = '#8e979e';
  for (const x of [152, 732]) ctx.fillRect(x, 0, 3, HEIGHT);
  icon(ctx, '#f15a48', 'M760 45L772 33L808 69L844 33L856 45L820 81L856 117L844 129L808 93L772 129L760 117L796 81Z');
  trainIcon(ctx);
  platformOne(ctx);
}

function trainIcon(ctx) {
  // Train pictogram, including the East Rail red waist stripe.
  icon(ctx, WHITE, 'M173 49Q175 23 214 23T255 49L260 105Q260 121 249 121H179Q168 121 168 105ZM186 124H200L193 137H176ZM228 124H242L252 137H235Z');
  icon(ctx, INK, 'M183 45Q187 36 214 36T245 45L250 83H178Z');
  icon(ctx, WHITE, 'M188 48H204V78H184ZM224 48H240L244 78H224Z');
  ctx.fillStyle = '#bd3346';
  ctx.fillRect(179, 86, 70, 18);
  ctx.fillStyle = WHITE;
  for (const x of [184, 229]) ctx.fillRect(x, 90, 15, 8);
}

function platformOne(ctx) {
  ctx.beginPath();
  ctx.arc(325, 80, 50, 0, 2 * Math.PI);
  ctx.fillStyle = '#59b6ed';
  ctx.fill();
  ctx.fillStyle = WHITE;
  ctx.font = `600 72px ${SANS}`;
  ctx.fillText('1', 305, 83);
  legend(ctx, 390, 327, '羅湖 / 落馬洲', 'Lo Wu / Lok Ma Chau');
}

// April 2025, B-side portal between the shops. Platform 1 is reached
// through this passage. Its sign includes the step-free transfer.
export function passageSign() {
  return sign(1016, ctx=>{
    icon(ctx, WHITE, 'M78 131L42 95V72L69 99V29H87V99L114 72V95Z');
    ctx.fillStyle='#edca56';
    ctx.fillRect(268,24,108,112);
    icon(ctx, INK, 'M279 79H365V127H279Z M289 67V48H280L294 31L308 48H299V67Z M343 31H353V51H362L348 68L334 51H343Z');
    ctx.fillStyle='#edca56';
    for (const x of [299,322,345]) ctx.fillRect(x-5,87,10,33);
    ctx.fillStyle=WHITE;
    ctx.beginPath();
    ctx.arc(444,36,12,0,Math.PI*2);
    ctx.fill();
    icon(ctx,WHITE,'M440 54H455V81H480L499 118L488 124L472 92H440Z');
    ctx.beginPath();
    ctx.strokeStyle=WHITE;
    ctx.lineWidth=9;
    ctx.arc(437,99,29,.18,4.51);
    ctx.stroke();
    ctx.translate(-12,0);
    trainIcon(ctx);
    ctx.translate(262,0);
    platformOne(ctx);
  });
}

function customer(ctx) {
  icon(ctx, WHITE, 'M78 131L42 95V72L69 99V29H87V99L114 72V95Z');
  // Hand, ticket and question mark above the unpaid passage.
  icon(ctx, WHITE, 'M174 137V61Q174 46 188 50V36Q188 24 203 27Q210 10 220 27Q236 23 236 38V76Q255 56 259 79L244 137Z');
  icon(ctx, '#dc2450', 'M178 85L235 56L248 83L191 113Z');
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(216, 106, 18, 0, 2 * Math.PI);
  ctx.fill();
  ctx.fillStyle = WHITE;
  ctx.font = `700 26px ${SANS}`;
  ctx.fillText('$', 209, 107);
  ctx.font = `700 71px ${SANS}`;
  ctx.fillText('?', 245, 53);
  legend(ctx, 318, 490, '客務中心', 'Customer Service Centre');
}

function transfer(letter, zh, en) {
  return sign(864, ctx => {
    arrow(ctx);
    ctx.fillStyle = '#156699';
    ctx.fillRect(145, 23, 114, 114);
    ctx.fillStyle = WHITE;
    ctx.font = `700 93px ${SANS}`;
    ctx.textAlign = 'center';
    ctx.fillText(letter, 202, 84);
    ctx.textAlign = 'left';
    legend(ctx, 285, 555, zh, en);
  });
}

export function createEntranceSigns() {
  return {
    name: sign(896, stationName, WHITE),
    loWu: sign(884, loWu),
    customer: sign(832, customer),
    campus: transfer('A', '香港中文大學', 'The Chinese University of Hong Kong'),
    interchange: transfer('B', '公共運輸交匯處', 'Public Transport Interchange'),
  };
}
