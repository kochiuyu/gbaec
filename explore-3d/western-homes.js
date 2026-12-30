// The west edge of the campus terrain bisects four hillside settlements.
// Each row holds Lands Department TopHeight minus BaseHeight (metres),
// roof colour class, optional rooftop core [east,south,bearing,radius]
// footprint in survey metres and storey count where reported. The
// small outbuilding at (-415,1025) has no BaseHeight. Its three-metre
// height uses the neighbouring grade. See data/campus-detail.md.
import { batch, rectangle, windows } from './ma-on-shan.js';
import homes from './data/western-homes.json' with { type: 'json' };

export const westernRings=Object.values(homes).flatMap(rows=>rows.map(row=>row[3]));

// Replace the foothill boxes only inside the resurveyed strip. They had
// merged Dragon Fountain and its four houses into one solid podium.
export function replacedWesternBlock(e,s) {
  return e>-900 && e<-482 && s>930 && s<2240;
}

const finishes=[0xe7dfcb,0xeae6e1,0xdad7cb,0xf0dac0,0xddded1];
const roofs=[0x908e89,0xbbbcb8,0xc8b49e,0xbb7259,0x7993a7,0xd9d7ce];
const cream=0xeee6d6, limestone=0xd9c9b7, steel=0x74848a;

// A maximum inscribed circle precomputed within each roof keeps lift
// heads and stair enclosures clear of the notches in the tower plans.
function plantRoom(deck,[e,s,angle,r],y,tower) {
  const a=angle*Math.PI/180;
  const w=Math.min(r*1.41,tower?9:3.3), d=Math.min(.88*r,tower?6:2.2);
  const room=rectangle(e,s,w,d,a), top=y+(tower?2.1:1.15);
  deck.sides(room,y,top,cream);
  deck.face(room,top,0xb0afab);
  if (!tower) return;
  const vents=rectangle(e,s,w*.69,d*.62,a);
  deck.sides(vents,top,top+.45,limestone);
  deck.face(vents,top+.45,steel);
}

export function westernHomes(site,grade) {
  const map=windows();
  // Independent culling cells keep Le Cap out of a Cheung Shue Tan
  // street view. Each cell has one wall mesh and one opaque detail mesh.
  for (const [area,rows] of Object.entries(homes)) {
    const walls=batch(site,area+'-facades',map);
    const deck=batch(site,area+'-roofs');
    for (const [h,tint,core,ring,storeys] of rows) {
      const levels=ring.map(p=>grade(...p));
      const low=Math.min(...levels), high=Math.max(...levels);
      const tower=h>16, estate=area==='lai' || tower;
      const [e,s]=ring[0];
      const seed=Math.floor(Math.abs(e+3*s)*10);
      const paint=estate?cream:finishes[seed%finishes.length];
      // Join the uphill edge without putting the whole ground floor on a
      // retaining wall. Skirts continue below the downhill terrain face.
      const base=high-Math.min((high-low)*.32,h*.34)+.12;
      const top=base+h, roof=top-(tower?2.55:0);
      const sill=base+(estate ? .54 : .23);
      deck.sides(ring,low-.85,sill,0xa79584);
      // Smaller village houses are typically three storeys in 8.2 m.
      // Tiny returns on notched towers are masonry, clear of window bays.
      const floors=storeys ?? Math.max(1,Math.round(h/2.95));
      for (let i=0;i<ring.length;i++) {
        const a=ring[i], b=ring[(i+1)%ring.length];
        const span=Math.hypot(b[0]-a[0],b[1]-a[1]);
        if (span<2.3) deck.panel(a,b,sill,roof-.28,limestone);
        else walls.panel(a,b,sill,roof-.28,paint,Math.round(span/3.5),floors);
      }
      deck.sides(ring,roof-.28,roof,cream);
      deck.face(ring,roof,roofs[tint]);
      if (core.length) plantRoom(deck,core,roof,tower);
    }
    walls.finish();
    deck.finish();
  }
}
