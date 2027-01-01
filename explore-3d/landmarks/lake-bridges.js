// Decks and approaches follow the routing vertices. Crooked Bridge also
// widens at the two turns marked on the Lands Department basemap.
import graph from '../data/cuhk-walks.json' with { type: 'json' };
import links from '../data/cuhk-pedestrian.json' with { type: 'json' };
import { lakeHeight } from './lake-site.js';
import { surveyToScene } from './survey-building.js';

export const lakeWalks = new Set([170336283,170336284,170336285,170336286,170336287,
  475648091,475648092,923320396,923320397,923320398,948693807,948693808,948693809]);
const path=id=>links.links.find(l=>l.id===id).nodes;
const at=(i,h)=>[...graph.nodes[i],h];
const mix=(p,q,t)=>p.map((v,i)=>v+(q[i]-v)*t);
const up=([x,s,h],d)=>[x,s,h+d];
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const unit=(a,b)=>[(b[1]-a[1])/distance(a,b),(a[0]-b[0])/distance(a,b)];
function offset(a,b,c) {
  const [u,v]=unit(a||b,a?b:c),[x,z]=unit(c?b:a,c||b),k=1+u*x+v*z;
  return (d,h=0)=>[b[0]+d*(u+x)/k,b[1]+d*(v+z)/k,b[2]+h];
}

// One colour batch for the structural details. Walking faces go in a
// separate buffer so a walker can never step onto a post or a lamp.
export function stonework(THREE,group,prefix='excellentiam') {
  const cells=new Map(),palette=new Map();
  function face(kind,col,a,b,c,d) {
    if(!cells.has(kind)) cells.set(kind,{p:[],rgb:[]});
    const {p,rgb}=cells.get(kind);
    if(!palette.has(col)) palette.set(col,new THREE.Color(col).toArray());
    const tint=palette.get(col);
    for (const point of [a,b,c,a,c,d]) {
      const [x,z]=surveyToScene(...point);
      p.push(x,lakeHeight(point[2]),z);
      rgb.push(...tint);
    }
  }
  function beam(a,b,width,height,colour) {
    const [u,v]=unit(a,b);
    const row=(pt,t)=>[pt[0]+u*t,pt[1]+v*t,pt[2]+height/2];
    const l=row(a,width/2),r=row(a,-width/2),s=row(b,-width/2),t=row(b,width/2);
    const top=[l,r,s,t],bottom=top.map(p=>up(p,-height));
    face(null,colour,...top);
    face(null,colour,...bottom.slice().reverse());
    for(let i=0;i<4;i++) {
      const j=(i+1)%4;
      face(null,colour,top[i],bottom[i],bottom[j],top[j]);
    }
  }
  function post([x,z,h],width,height,tint) {
    beam([x,z-width/2,h+height/2],[x,z+width/2,h+height/2],width,height,tint);
  }
  function finish() {
    for(const [kind,{p,rgb}] of cells) {
      const geo=new THREE.BufferGeometry();
      geo.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
      geo.setAttribute('color',new THREE.Float32BufferAttribute(rgb,3));
      geo.computeVertexNormals();
      const mesh=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({
        vertexColors:true,side:THREE.DoubleSide,roughness:.87,
      }));
      mesh.name=prefix+'-'+(kind||'stonework');
      if(kind) mesh.userData.walkDeck=kind;
      mesh.receiveShadow=true;
      mesh.castShadow=!kind;
      group.add(mesh);
    }
  }
  return {face,beam,post,finish};
}

function crookedBridge({beam,post,face},walls,lamp) {
  // The centreline alone misses the viewing bays. These five points at
  // each bend trace the outside return, its long face and the inner pivot
  // in the basemap. Use the same outlines for paving, parapets and walls.
  const level=(e,s)=>[e,s,3.99];
  const west=at(808,3.99),east=at(811,3.99);
  const start=offset(null,west,at(809,3.99)),end=offset(at(810,3.99),east,null);
  const first=[level(568.89,2164.93),level(570.07,2165.89),level(573.31,2162.05),
    level(572,2160.88),level(569.37,2162.05)];
  const second=[level(572.75,2142.83),level(571.37,2141.66),level(574.62,2137.81),
    level(576.07,2138.84),level(575.24,2141.86)];
  const half=2.23/2;
  const tones=[0xc2b49b,0xb9ac95,0xcbbc9f],stone=0x807566,white=0xeeeae0,iron=0x353638;
  function span(left,right,toLeft,toRight) {
    const n=Math.round(distance(mix(left,right,.5),mix(toLeft,toRight,.5))/.29);
    for(let i=0;i<n;i++) {
      const a=mix(left,toLeft,i/n),b=mix(right,toRight,i/n);
      const c=mix(left,toLeft,(i+1)/n),d=mix(right,toRight,(i+1)/n);
      face('bridge',tones[i%3],a,b,d,c);
      face(null,stone,up(a,.003),up(b,.003),up(mix(b,d,.032),.003),up(mix(a,c,.032),.003));
      for(let t=i%2?.125:.25;t<1;t+=.25) {
        face(null,stone,up(mix(a,b,t),.003),up(mix(a,b,t+.004),.003),
          up(mix(c,d,t+.004),.003),up(mix(c,d,t),.003));
      }
    }
  }
  function bay([a,b,c,d,pivot]) {
    const middle=mix(b,c,.5);
    face('bridge',tones[0],pivot,a,b,middle);
    face('bridge',tones[0],pivot,middle,c,d);
    for(const point of [a,middle,d]) beam(up(point,.003),up(pivot,.003),.016,.006,stone);
  }
  span(start(half),start(-half),first[4],first[0]);
  bay(first);
  span(first[4],first[3],second[0],second[4]);
  bay([second[3],second[2],second[1],second[0],second[4]]);
  span(second[3],second[4],end(half),end(-half));

  function parapet(points,side) {
    const sections=points.map((p,i)=>offset(points[i-1],p,points[i+1]));
    const line=sections.map(row=>row(side*.125));
    for(let i=1;i<points.length;i++) {
      const a=line[i-1],b=line[i],length=distance(a,b);
      const from=sections[i-1],to=sections[i];
      walls.push([from(0),to(0),to(side*.25),from(side*.25)].map(p=>p.slice(0,2)));
      face(null,0x887f71,from(0),to(0),to(0,-.67),from(0,-.67));
      const rail=(h,w,d,tint)=>beam(up(a,h),up(b,h),w,d,tint);
      rail(.18,.166,.07,stone);
      rail(.376,.16,.322,white);
      rail(.582,.17,.09,stone);
      for(const h of [.717,.815,.913]) rail(h,.026,.026,iron);
      rail(1.025,.094,.066,0xa66b48);
      // Walkway and lake photographs show two short white supports
      // between lantern piers. Spacing and cross sections are estimates.
      const count=length>10?3*Math.round(length/6.2):Math.max(1,Math.round(length/2.3));
      for(let j=0;j<=count;j++) {
        const base=mix(a,b,j/count);
        if(j===count && i<points.length-1) continue;
        if(j%3===0 || j===count) {
          post(base,.247,1.1,white);
          lamp(up(base,1.1),.22,.18,iron);
        } else {
          post(base,.205,.633,white);
          post(up(base,.633),.05,.385,iron);
        }
        if(j<count) for(let k=0;k<3;k++) for(const d of [-.024,.024]) {
          post(up(mix(a,b,(j+(k+1)/4+d)/count),k===1?.717:.815),.014,k===1?.098:.19,iron);
        }
      }
    }
  }
  parapet([start(half),first[4],...second.slice(0,4),end(half)],-1);
  parapet([start(-half),...first.slice(0,4),second[4],end(-half)],1);
}

export function addBridges(parts, walls, ground) {
  const {beam,post,face}=parts;
  const granite=0x968e81, ash=0xc9c0ad, chalk=0xeeeae0,iron=0x383d3d;
  function lamp(p,h,w,roof) {
    post(p,w,.05,iron);
    post(up(p,.05),w*.81,h,0xfff3d3);
    for(const x of [-1,1]) for(const z of [-1,1])
      post([p[0]+x*w*.41,p[1]+z*w*.41,p[2]+.05],.019,h,iron);
    post(up(p,.05+h),w*1.12,.036,iron);
    const ring=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,z])=>[p[0]+x*w*.52,p[1]+z*w*.52,p[2]+h+.086]);
    for(let i=0;i<4;i++) {
      const a=ring[i],b=ring[(i+1)%4],peak=up(p,h+.086+w*.27);
      face(null,roof,a,b,peak,peak);
    }
  }

  function walk(points,width,style) {
    const half=width/2;
    const sections=points.map((p,i)=>offset(points[i-1],p,points[i+1]));
    const arch=style==='arch',flat=style==='flat';
    const kind=arch||flat?'bridge':'path';
    const colours=[0xb4aa98,0xbeb5a4,0xc4baaa];
    for(let i=1;i<points.length;i++) {
      const start=sections[i-1],end=sections[i],length=distance(points[i-1],points[i]);
      const p=(d,h,t)=>mix(start(d,h),end(d,h),t);
      const n=Math.max(1,Math.round(length/(arch?.47:.61)));
      for(let j=0;j<n;j++) {
        const a=j/n,b=(j+1)/n;
        face(kind,colours[(i+j)%3],p(half,0,a),p(-half,0,a),p(-half,0,b),p(half,0,b));
        beam(p(-half,.003,a),p(half,.003,a),.014,.006,granite);
        if(kind==='bridge') {
          const seam=j%2 ? .24 : -.24;
          beam(p(seam,.003,a),p(seam,.003,b),.012,.006,granite);
        }
      }
      for(const sign of [-1,1]) {
        const d=sign*half;
        const sill=(row)=>{
          // Granite spandrels drop to the springing of one circular arch.
          const [x,s,h]=row(d);
          const archH=1.77+Math.sqrt(Math.max(0,3.94**2-(s-2140.57)**2));
          return [x,s,arch?Math.max(2.72,archH):h-(kind==='path'?1.25:.31)];
        };
        face(null,arch?granite:ash,start(d),end(d),sill(end),sill(start));
        if(kind==='path') continue;
        const a=sign*(half-.095);
        walls.push([start(a-.083),end(a-.083),end(a+.083),start(a+.083)].map(pt=>pt.slice(0,2)));
        const rail=(y,w,h,c)=>beam(start(a,y),end(a,y),w,h,c);
        if(arch) {
          rail(.06,.24,.12,granite);
          rail(.392,.15,.555,ash);
          rail(.68,.19,.082,granite);
          rail(.978,.155,.132,granite);
          // Each pale panel runs across two of the deck profile sections.
          for (const side of [-1,1]) {
            const inset=a+side*.081;
            const x=j=>p(inset,.4,j);
            beam(x(i%2?.19:0),x(i%2?1:.81),.022,.43,chalk);
            beam(x(i%2?.15:0),x(i%2?1:.85),.021,.34,chalk);
          }
          if(i%2===1) {
            const base=start(a);
            const main=(i-1)%4===0;
            post(base,main?.28:.17,main?1.105:.95,granite);
            if(main && (i===1 || i===9 || i===13)) lamp(up(base,1.105),.13,.305,chalk);
          }
          if(i===points.length-1) {
            post(end(a),.28,1.105,granite);
            lamp(end(a,1.105),.13,.305,chalk);
          }
        } else {
          rail(.224,.165,.238,chalk);
          for(const h of [.45,.64,.83]) rail(h,.034,.035,iron);
          rail(1,.09,.07,0x885d40);
          const count=Math.max(1,Math.round(distance(start(a),end(a))/2.35));
          for(let j=0;j<=count;j++) {
            const q=p(a,0,j/count);
            if(j<count || i===points.length-1) {
              post(q,.196,1.065,chalk);
              post(up(q,1.03),.244,.05,ash);
            }
            for(let k=1;k<6 && j<count;k++) post(p(a,k%2?.45:.64,(j+k/6)/count),.028,.19,iron);
          }
        }
      }
      if(arch) {
        const spring=row=>Math.max(2.72,1.77+Math.sqrt(Math.max(0,3.94**2-(row(0)[1]-2140.57)**2)))-row(0)[2];
        face(null,0x8c8374,start(half,spring(start)),start(-half,spring(start)),end(-half,spring(end)),end(half,spring(end)));
      } else if (kind==='bridge') {
        const count=Math.ceil(length/5);
        for (let j=0;j<count;j++) {
          const q=p(0,-.92,j/count);
          beam(p(-half*.86,-.39,j/count),p(half*.86,-.39,j/count),.29,.19,ash);
          for(const d of [-.58,.58]) post([...p(d,0,j/count).slice(0,2),2.72],.28,q[2]+.55-2.72,ash);
        }
      }
    }
  }

  // Profile sampled across the crown in CEDD DSM 7NE22A.
  walk([at(798,4.66),at(799,4.78)],2.1);
  const profile=[4.78,4.97,5.18,5.39,5.57,5.74,5.90,6.03,6.12,6.15,6.12,6.01,5.85,5.66,5.45,5.26,5.08,4.94,4.86];
  // The college photograph shows five stone panels to either side of
  // the crown. Resample the measured profile at half-panel intervals.
  walk(Array.from({length:21},(_,i)=>{
    const t=i*(profile.length-1)/20,j=Math.min(profile.length-2,Math.floor(t));
    return [474.6,2132.6+16.2*i/20,profile[j]+(profile[j+1]-profile[j])*(t-j)];
  }),2.59,'arch');
  walk([at(3187,4.86),at(1985,4.86)],2.15);

  // On the long crossing the LiDAR returns fall close to 3.99 throughout.
  // Split the short change of grade over the two banks only.
  // Keep the full width of the stadium path level at the T junction.
  walk([at(2030,4.94),[548.42,2171.24,4.94],at(808,3.99)],2.12);
  crookedBridge(parts,walls,lamp);
  walk([at(811,3.99),at(812,5.16)],2.12);
  // End the rails at the water so the two cross paths stay open.
  walk([at(800,4.70),at(801,4.79)],1.88);
  walk([at(801,4.79),at(2937,4.76)],1.88,'flat');
  walk([at(2937,4.76),at(2017,4.66)],1.88);
  walk([at(807,Math.max(4.98,ground(...graph.nodes[807])+.06)),[447.5,2124.3,4.91]],1.92);
  walk([[447.5,2124.3,4.91],at(806,4.76)],1.93,'flat');
  walk([at(806,4.76),at(805,4.71),at(798,4.66),at(804,4.66),at(803,4.66),at(802,4.66)],1.89);
  walk(path(475648091).map(i=>at(i,4.66)),2.17);

  // The north walk separates around the planted lawn. The lower branch
  // is set into the wall and the upper branch follows the trees.
  const bank=(ids,width)=>{
    const line=[];
    for(let i=1;i<ids.length;i++) {
      const a=graph.nodes[ids[i-1]],b=graph.nodes[ids[i]],n=Math.ceil(distance(a,b)/1.6);
      for(let j=0;j<n+Number(i===ids.length-1);j++) {
        const [e,s]=mix(a,b,j/n);
        const h=ground(e,s)+.085;
        line.push([e,s,h]);
      }
    }
    walk(line,width);
  };
  bank(path(170336287).slice(1),2.42);
  bank(path(475648092),2.1);
  bank(path(923320398),1.76);
  // Link 150007260 connects the eastern stair to the lower branch.
  walk([at(820,4.564),[514.7,2093.3,ground(514.7,2093.3)+.082]],1.76);
}
