// Survey metres. u runs from the public concourse to the lift, v crosses
// the island. The same local frame drives doors, collision and lift travel.
import links from './data/ma-on-shan-bridges.json' with { type: 'json' };

// The Tuen Ma C-Train has a longer gap across each joint than
// between adjacent doorways within a saloon. Share the same stations
// along the train for the sliding leaves, fixed gates and walking logic.
export const cars = 8, bays = 5, carLength = 24.136, pitch = 4.22;
export const hasOpenBay = i => i===2 || i===5;
export const poleOffsets = [-1.5,-.5,.5,1.5].map(i=>i*pitch);
export const doorCount = cars*bays;
export const centre = r => (r.start+r.end)/2;
export const carCentre = i => (i-(cars-1)/2)*carLength;
export const doorAt = i => carCentre(Math.floor(i/bays)) + (i%bays-2)*pitch;
export function nearestDoor(x) {
  const i=Math.max(0,Math.min(cars-1,Math.floor(x/carLength+cars/2)));
  const offset=Math.max(-2,Math.min(2,Math.round((x-carCentre(i))/pitch)));
  return i*bays+2+offset;
}

export const stations = links.stations.map(station => {
  const {gate, lift, ends, floor, platform, id} = station;
  const dx=lift[0]-gate[0], dz=lift[1]-gate[1], length=Math.hypot(dx,dz);
  const c=dx/length, s=dz/length;
  const at=(u,v)=>[gate[0]+c*u-s*v,gate[1]+s*u+c*v];
  const local=([x,z])=>[(x-gate[0])*c+(z-gate[1])*s,(z-gate[1])*c-(x-gate[0])*s];
  // Extend the original short islands symmetrically along the straight
  // portion of track, staying beneath the existing station canopies.
  const middle=(local(ends[0])[0]+local(ends[1])[0])/2;
  const start=middle-96, end=middle+96;
  const stops=[
    {h:floor, name:'Concourse', direction:-1},
    {h:platform, name:'Platforms', direction:-1},
  ];
  if (id==='heng-on-station') stops.push({h:4.44, name:'Exit C', direction:1});
  function pose(u,v,h,sign) {
    const [e,south]=at(u,v);
    return {e,s:south,h,de:c*sign,ds:s*sign,pitch:-.12};
  }
  for (const stop of stops) {
    stop.arrival=pose(length,0,stop.h,stop.direction);
    stop.targets=stops.filter(other=>other!==stop);
  }
  return {...station,at,local,length,start,end,stops,yaw:Math.atan2(s,c),
    entrance:pose(0,0,floor,1)};
});

// The three public lifts stay outside the fare zone. Each one points
// the arriving passenger through the opening of that particular cabin.
const parkLifts=[links.parkLift,...links.gardenLifts].map(([approach,[east,south]])=>{
  const heading=Math.atan2(approach[1]-south,approach[0]-east);
  const stops=[{name:'Street level',h:4.44},{name:'Footbridge',h:10.5}];
  for (const stop of stops) {
    stop.title='Park lift';
    stop.arrival={e:east,s:south,h:stop.h,de:Math.cos(heading),ds:Math.sin(heading),pitch:-.12};
    stop.targets=stops.filter(other=>other!==stop);
  }
  return {east,south,stops};
});

export function stationLift(e,s,h) {
  for(const {east,south,stops} of parkLifts) {
    if(Math.hypot(e-east,s-south)<1.04) return stops.find(stop=>Math.abs(stop.h-h)<.18);
  }
  for (const station of stations) {
    const [u,v]=station.local([e,s]);
    if (Math.abs(u-station.length)>1.22 || Math.abs(v)>1.05) continue;
    return station.stops.find(stop=>Math.abs(stop.h-h)<.18);
  }
}

// These surfaces are entered through a gate or lift, never by tapping
// the station roof. They are kept separate from the pavement underneath.
export const stationWalks=[];
const silver=0xc1cace, steel=0x556471, dark=0x35424a, white=0xf4f4ee;
const accents={
  'ma-on-shan-station':0xb893be, 'wu-kai-sha-station':0xba6051,
  'heng-on-station':0xa6c6d8, 'tai-shui-hang-station':0x79ccc4,
};

export function addStationWalks(deck,tiles,lights) {
  stationWalks.length=0;
  for (const station of stations) {
    const {at,local,id,floor,platform,start,end,length,yaw,stops}=station;
    const accent=accents[id];
    const rect=(a,b,l,r)=>[at(a,l),at(a,r),at(b,r),at(b,l)];
    const walk=(a,b,l,r,h)=>stationWalks.push(rect(a,b,l,r).map(p=>[...p,h]));
    function box(u,v,len,width,h,height,color) {
      const ring=rect(u-len/2,u+len/2,v-width/2,v+width/2);
      deck.sides(ring,h,h+height,color);
      deck.face(ring,h+height,color);
    }

    // The wider centre channel has its leaves retracted. Side channels
    // retain the red gate flaps and Octopus readers seen in the halls.
    function gates(u,h,count) {
      for (const sign of [-1,1]) for (let j=0;j<count;j++) {
        const v=sign*(1.24+j*1.08);
        box(u,v,1.58,.33,h,.12,steel);
        box(u,v,1.52,.28,h+.12,.9,silver);
        box(u,v,1.54,.29,h+1.02,.1,dark);
        for (const d of [-1,1]) {
          box(u+d*.51,v,.34,.2,h+1.12,.045,0xf0bb32);
          lights.panel(at(u+d*.77,v-.09),at(u+d*.77,v+.09),h+.68,h+.82,
            j===0 ? 0x34e9ae : 0xd84746);
        }
        if (j) box(u,v-sign*.54,.11,.8,h+.47,.55,0xae2343);
      }
    }
    gates(3.18,floor,4);
    walk(0,4.25,-.88,.88,floor);
    walk(4.25,length-1.94,-2.6,2.6,floor);
    const top=floor+(floor<1 ? 3.56 : 3.85);
    deck.face(rect(0,length,-.17,.17),floor+.042,dark);
    for (let u=6.4;u<length-1.8;u+=3) {
      deck.face(rect(u,u+.15,-3.28,3.28),top-.24,steel);
      for (const sign of [-1,1]) {
        const v=sign*1.5;
        lights.face(rect(u-1.45,u+1.45,v-.12,v+.12),top-.31,white);
        box(u,sign*3.18,.32,.27,floor,top-floor,accent);
      }
    }

    // Heng On has a separate street entrance on the far side of the
    // lift. Its gate opens onto the intermediate paid landing.
    if (stops.length===3) {
      const far=local(links.exitC[1])[0];
      const h=stops[2].h;
      gates(far-2.2,h,2);
      walk(length+1.94,far+1.2,-.89,.89,h);
      tiles.face(rect(length-2,far,-3,3),h,0xe0dacf,[],yaw);
      lights.face(rect(length-2,far,-3,3),h+3.92,0x707b80);
      deck.face(rect(length-2,far,-3,3),h+4.05,silver);
      deck.face(rect(length,far,-.17,.17),h+.035,dark);
      for (const sign of [-1,1]) {
        deck.panel(at(length-2,sign*3),at(far,sign*3),h,h+4.05,0xd3cec2);
        lights.face(rect(length,far,sign*1.5-.12,sign*1.5+.12),h+3.83,white);
      }
      deck.panel(at(length-2,-3),at(length-2,3),h,h+4.05,silver);
    }

    // Each landing has a recessed, open cabin. Reversing the facing
    // direction on arrival lets the walker step out without turning.
    for (const {h,direction:d} of stops) {
      const face=length+d*1.6, back=length-d*1.6;
      walk(length-d*.96,length+d*2.15,-.91,.91,h);
      box(back,0,.14,3.25,h,3.5,silver);
      // Brushed metal wall panels, handrail and recessed car controls.
      for (const v of [-1,0,1]) {
        box(back+d*.1,v,.12,.98,h+.16,2.96,v ? 0xa9b9c2 : 0xbcc9cd);
        box(back+d*.17,v,.025,.97,h+2.48,.035,steel);
      }
      box(back+d*.19,.68,.08,.37,h+1.21,.94,dark);
      for (const y of [1.36,1.58,1.8]) {
        box(back+d*.24,.68,.035,.13,h+y,.13,y===1.58 ? 0xffcd65 : white);
      }
      lights.panel(at(back+d*.25,.54),at(back+d*.25,.82),h+2,h+2.06,0x75e8be);
      for (const v of [-1.39,1.39]) {
        lights.panel(at(back+d*.19,v-.035),at(back+d*.19,v+.035),h+.23,h+3,0xfffee4);
      }
      box(back+d*.18,0,.06,2.62,h+1.04,.09,white);
      for (const sign of [-1,1]) {
        box(length,sign*1.6,3.2,.15,h,3.5,silver);
        box(face,sign*1.37,.21,.55,h,3.5,steel);
        box(face+d*.13,sign*1.35,.08,.25,h+1.07,.85,dark);
        box(face+d*.18,sign*1.35,.05,.14,h+1.44,.14,0xffd65b);
        box(length,sign*1.49,2.95,.07,h+1.04,.09,white);
      }
      box(face,0,.24,3.3,h+3.16,.34,accent);
      lights.face(rect(length-1.54,length+1.54,-1.53,1.53),h+3.23,white);
      deck.face(rect(length-1.6,length+1.6,-1.54,1.54),h+.045,0x9faeb4);
    }

    // Both sides of the same island are accessible around the lift core.
    // Keep the walkable edge inside the half-height platform gates.
    const h=platform, edge=4.65, roof=h+4.48;
    const slab=rect(start,end,-edge,edge);
    deck.sides(slab,h-1.53,h,0x98999b);
    tiles.face(slab,h,0xe0ddda,[],yaw);
    lights.face(slab,roof,0x848a8b);
    for (const sign of [-1,1]) {
      const v=sign*edge;
      walk(start+.5,end-.5,sign*2,sign*4.16,h);
      for (const [inset,w,tint] of [[.2,.35,steel],[.48,.11,0xe6af32],[1.52,.32,dark]]) {
        const z=v-sign*inset;
        deck.face(rect(start,end,z-w/2,z+w/2),h+.025,tint);
      }
      const fence=(a,b)=>{
        deck.panel(at(a,v),at(b,v),h,h+.52,silver);
        deck.panel(at(a,v),at(b,v),h+1.48,h+1.59,steel);
        for (const y of [.68,1.27]) deck.panel(at(a,v),at(b,v),h+y,h+y+.06,steel);
      };
      let last=start;
      for (let i=0;i<doorCount;i++) {
        const u=centre(station)+doorAt(i);
        fence(last,u-.84);
        last=u+.84;
        for (const x of [u-.9,u+.9]) box(x,v,.12,.17,h,1.61,dark);
        // Paired boarding marks leave the middle clear for alighting.
        for (const side of [-1,1]) {
          const x=u+side*.87, z=v-sign*.76;
          deck.face([[x-.15,z],[x+.15,z],[x,z+.26*sign]].map(p=>at(...p)),h+.038,0x399c99);
        }
        const a=i ? (u+centre(station)+doorAt(i-1))/2 : start+.5;
        box(a,v,.65,.29,h,1.64,silver);
        lights.face(rect(a,i+1<doorCount ? (u+centre(station)+doorAt(i+1))/2 : end-.5,v*.78-.13,v*.78+.13),roof-.53,0xfffeed);
      }
      fence(last,end);
      for (const inset of [.72,1,1.35,2.84]) {
        const z=v-sign*inset;
        deck.face(rect(start,end,z-.09,z+.09),roof-.23,steel);
      }
    }
    for (const u of [start,end]) deck.panel(at(u,-edge),at(u,edge),h,h+1.58,steel);
    // Crossovers fill the gaps between columns. Leave a buffer round
    // each post and the three solid sides of the lift.
    let cursor=start+.5;
    const posts=[];
    for (let u=start+4;u<end-1;u+=8) {
      box(u,0,.25,9.3,roof-.48,.48,steel);
      for (let i=1;i<4 && u+2*i<end;i++) {
        deck.face(rect(u+2*i-.06,u+2*i+.06,-4.62,4.62),roof-.24,steel);
      }
      if (Math.abs(u-length)>5) posts.push(u);
    }
    for (const u of [...posts,length].sort((a,b)=>a-b)) {
      const half=u===length ? 1.94 : .68;
      walk(cursor,u-half,-2,2,h);
      cursor=u+half;
      if (u===length) continue;
      box(u,0,.62,.62,h,4.3,accent);
      box(u,0,.73,.73,h,.26,silver);
      box(u,0,.79,.79,h+3.4,.42,white);
    }
    walk(cursor,end-.5,-2,2,h);
  }
}
