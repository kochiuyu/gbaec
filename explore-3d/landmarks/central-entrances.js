// Paving in local east / south metres and heights in mPD. Both buildings
// straddle a slope. The road, terrace and thresholds have distinct levels.
import { railTube } from './library-rails.js';
import { surveyToScene, SCALE } from './survey-building.js';

export function addCentralEntrances(THREE, {face, slab, block, wall, surfaces, barriers}) {
  const stone=0xbfb8ab, granite=0x99948b, brick=0xb98972, steel=0x9aa9ad;
  const tube=(line,r=.024)=>railTube(THREE,(...args)=>face('detail',...args),line,r,steel);
  const street=(e,s)=>surfaces.height(...surveyToScene(e,s),Infinity,'campus-roads')/SCALE+12;
  function bed(w,n,e,s,h,colour) {
    block(0x827d72,w,n,e,s,h,2.5);
    block(0xd8d1c1,w-.035,n-.035,e+.035,s+.035,h+.06,.07);
    block(colour,w+.1,n+.09,e-.1,s-.09,h+.45,.4);
    barriers.push([[w,n],[e,n],[e,s],[w,s]]);
  }

  // Some previews only include the roads on Library Boulevard.
  if (!Number.isFinite(street(-159,1696))) return;

  // Lee Shau Kee. Carry the Fung King Hey approach through the covered
  // gallery. Keep the north/south path open all the way to the next stair.
  // Close the short gap between the service drive and the footpath.
  slab('path',stone,-83.3,1724.74,-80.6,1726.66,x=>112.22-.088*(x+83.3));
  const floor=111;
  slab('path',0xd8cabc,-74.55,1729.9,-68,1733.7,floor);
  for (let e=-74;e<-68;e+=.75)
    slab('inlay',stone,e,1729.9,e+.019,1733.7,floor+.004);
  for (let s=1730.3;s<1733.7;s+=.75)
    slab('inlay',stone,-74.55,s,-68,s+.019,floor+.004);
  for (const s of [1729.9,1733.7]) {
    wall(granite,[-74.55,s,floor],[-68,s,floor],2.55);
    bed(-72.5,s<1731?s-1.15:s,-68.15,s<1731?s:s+1.15,floor+.39,0x678032);
  }
  // Planters line the transverse paths to the north and south wings.
  for (let i=0;i<4;i++) {
    const x=-104.5+5.3*i, h=114.95-.39*i;
    bed(x,1721.02,x+2.6,1722.83,h,0x55753a);
    bed(x,1728.12,x+2.6,1729.38,h-.71,0x658344);
  }

  // Leung Kau Kui, lower lane. The slope runs away from this entrance
  // towards the southern return, so keep the apron on the road bench.
  slab('path',stone,-185.2,1689.17,-181,1691.83,x=>112.34+.116*(x+181));
  slab('path',stone,-181,1689.17,-180,1691.83,112.34);
  for (const z of [1689.17,1691.83]) {
    wall(granite,[-185.2,z,111.853],[-181,z,112.34],3.75);
    wall(granite,[-181,z,112.34],[-180,z,112.34],3.75);
    const profile=[[-184.1,111.98],[-182.1,112.21],[-181,112.34],[-180.35,112.34]];
    for (const [x,h] of profile) tube([[x,z,h],[x,z,h+.96]]);
    for (const y of [.45,.96]) tube(profile.map(([x,h])=>[x,z,h+y]));
    barriers.push([[-184.1,z-.04],[-180.35,z-.04],[-180.35,z+.04],[-184.1,z+.04]]);
  }

  // Leung Kau Kui. Both doors are approached from the end of a raised
  // walk, turning through 90 degrees for the last flight. Use local
  // coordinates (u out from the wall, v along it) at the angled portico.
  const main=(u,v,h)=>[-169+u,1695.5+v,h];
  const north=(u,v,h)=>[-157.72+.935*u-.354*v,1654.2+.354*u+.935*v,h];
  const pale=0xd4d5d0;
  function pad(point,u,v,r,s,h,k=h,kind='path',colour=stone) {
    face(kind,colour,point(u,v,h),point(u,s,k),point(r,s,k),point(r,v,h));
  }
  function barrier(point,u,v,r,s) {
    barriers.push([point(u,v),point(r,v),point(r,s),point(u,s)].map(p=>p.slice(0,2)));
  }
  // Five exposed tread edges at each door, with a grip mounted
  // on the inside of the white cheek walls. Hold the top landing level.
  function doorway(point,half,foot,landing,top) {
    const pitch=.29, rise=(top-landing)/5;
    for (let i=0;i<5;i++) {
      const u=foot-i*pitch, h=landing+(i+1)*rise;
      pad(point,i===4 ? 0 : u-pitch,-half,u,half,h,h,'steps');
      pad(point,u-.042,-half,u,half,h+.004,h+.004,'inlay',0xede6d8);
      wall(granite,point(u,-half,h),point(u,half,h),rise+.005);
    }
    for (const sign of [-1,1]) {
      const a=sign*half,b=sign*(half+.16),z=sign*(half-.092);
      const line=[[0,top],[foot-4*pitch,top],[foot,landing+rise]];
      for (let i=1;i<line.length;i++) {
        const [u,h]=line[i-1],[r,k]=line[i];
        for (const v of [a,b]) wall(pale,point(u,v,h+1),point(r,v,k+1),5.8);
        face('detail',pale,point(u,a,h+1),point(u,b,h+1),point(r,b,k+1),point(r,a,k+1));
      }
      wall(pale,point(foot,a,landing+rise+1),point(foot,b,landing+rise+1),5.8);
      tube([[.34,top],[foot-4*pitch,top],[foot-.08,landing+rise+.08*rise/pitch]]
        .map(([u,h])=>point(u,z,h+.87)),.0225);
      for (const [u,h] of [[.42,top],[foot-4*pitch,top],[foot-.16,landing+rise+.16*rise/pitch]])
        tube([point(u,a,h+.81),point(u,z,h+.81),point(u,z,h+.87)],.013);
      barrier(point,0,z,foot,b);
    }
  }

  // One continuous guard over the retaining wall. Keep each post on
  // the same profile as the grip, including the two intermediate rests.
  function guard(point,u,profile,returnAtFoot=false) {
    for (const height of [.33,.61,.89])
      tube(profile.map(([v,h])=>point(u,v,h+height)));
    for (let i=1;i<profile.length;i++) {
      const [v,h]=profile[i-1],[s,k]=profile[i];
      // At the parking end the edge wall deepens towards the last
      // nosing. Set the post back and return the tubes over the toe.
      const toe=returnAtFoot && i===profile.length-1;
      const bayEnd=s-(toe ? .22 : 0);
      const bays=Math.ceil((bayEnd-v)/1.28);
      for (let j=i===1 ? 0 : 1;j<=bays;j++) {
        const z=v+(bayEnd-v)*j/bays, t=(z-v)/(s-v), y=h+(k-h)*t;
        tube([point(u,z,y+.08),point(u,z,y+.89)],.026);
      }
      const top=k+(toe ? .26 : .11);
      for (const x of [u-.09,u+.09]) wall(pale,point(x,v,h+.11),point(x,s,top),5.7);
      pad(point,u-.09,v,u+.09,s,h+.11,top,'detail',pale);
      if (toe) {
        tube([point(u,s,k+.33),point(u,s,k+.89)]);
        wall(pale,point(u-.09,s,top),point(u+.09,s,top),.4);
      }
    }
    barrier(point,u-.09,profile[0][0],u+.09,profile.at(-1)[0]);
  }
  // Longitudinal stairs run in either direction from the upper nosing.
  function flight(point,left,right,start,top,base,count,pitch) {
    const drop=(top-base)/count;
    for (let i=0;i<count;i++) {
      const v=start+i*pitch,h=top-i*drop;
      wall(granite,point(left,v,h),point(right,v,h),drop+.006);
      pad(point,left,v-.043*Math.sign(pitch),right,v,h+.004,h+.004,'inlay',0xece6d7);
      if (i+1<count) pad(point,left,v,right,v+pitch,h-drop,h-drop,'steps');
    }
  }

  // 7-NE-16D-20. The three side steps and the transverse flight
  // meet on the same 118.8 mPD landing behind the roadside guard.
  doorway(north,1.46,1.81,118.8,119.6);
  pad(north,1.81,-2.25,3.45,1.66,118.8);
  flight(north,1.81,3.45,1.66,118.8,118.29,3,.36);
  pad(north,1.81,2.38,3.45,3.5,118.29,118.23);
  guard(north,3.39,[[-2.25,118.8],[1.66,118.8],[2.38,118.46],[2.74,118.29]]);
  wall(granite,north(1.81,-2.25,118.8),north(1.81,3.5,118.23),5);
  pad(north,1.81,-3.6,3.45,-2.25,118.84,118.8);

  // Main terrace. The northern pair of steps is just off the crossing.
  // There is no gap through the guard opposite the glazed doors.
  doorway(main,2.83,2.34,115.60,116.40);
  pad(main,2.34,-3.16,4,6.57,115.6);
  flight(main,2.34,4,-3.16,115.6,115.3,2,-.32);
  pad(main,2.34,-5.25,4,-3.48,115.3);
  pad(main,2.34,-8.35,4,-5.25,115.68,115.3);
  for (const [n,s] of [[-5.25,-2.99],[2.99,6.57]]) {
    bed(-168.96,1695.5+n,-166.67,1695.5+s,115.93,0x536e35);
  }

  // The straight guard in 7-NE-21B-5 lines up with the outer edge
  // of the raised walk. The parking views resolve six and seven nosings
  // on the lower two flights. The upper flight is partly screened.
  // Local start, levels in mPD, rises, going and estimated grip height.
  const stairs=[
    [6.57,115.6,114.25,9,.304,.84],
    [11.56,114.25,113.43,6,.31,.85],
    [15.93,113.43,112.70,7,.30,.80],
  ];
  const profile=[[-3.16,115.6]];
  const left=2.34, right=4, u=left+.05;
  for (const [i,[start,h,k,count,pitch,grip]] of stairs.entries()) {
    const drop=(h-k)/count, end=start+(count-1)*pitch;
    const next=stairs[i+1]?.[0], foot=end+pitch;
    flight(main,left,right,start,h,k,count,pitch);
    pad(main,left,end,right,next ?? 19.46,k);
    profile.push([start,h]);
    if (next) profile.push([foot,k]);
    else profile.push([end,k+drop]);

    const line=[[start,h],[foot,k]];
    if (next) line.push([next,k]);
    for (let j=1;j<line.length;j++) {
      const [v,a]=line[j-1],[s,b]=line[j];
      for (const x of [u-.13,u]) wall(pale,main(x,v,a+1.1),main(x,s,b+1.1),5);
      pad(main,u-.13,v,u,s,a+1.1,b+1.1,'detail',pale);
    }
    if (!i) wall(pale,main(u-.13,start,h+1.1),main(u,start,h+1.1),1.1);
    if (!next) wall(pale,main(u-.13,foot,k+1.1),main(u,foot,k+1.1),1.1);
    barrier(main,u-.13,start,u+.09,next ?? foot);
    // Each wall grip has its own three brackets and stops at the
    // landing. Do not draw a horizontal tube across the rest.
    const at=(v,offset=0,lateral=.09)=>
      main(u+lateral,v,h+grip-(v-start)*drop/pitch+offset);
    tube([at(start-.06),at(end+.08)],.0225);
    for (const v of [start+.05,(start+end)/2,end-.05])
      tube([at(v,-.08,0),at(v,-.08),at(v)],.013);
  }
  guard(main,right,profile,true);

  // The brick pavement follows the road, separately from the level
  // terrace. Leave a clear path from the zebra through the north gap.
  // The rail beside the red pavers is separate from the raised guard.
  const posts=Array.from({length:8},(_,i)=>[-162.05,1692.9+1.12*i]);
  function fence(line) {
    const points=line.map(([x,s])=>[x,s,street(-159.2,s)+.056]);
    for (const h of [.28,.52,.76,1]) tube(points.map(([x,s,y])=>[x,s,y+h]));
    for (const [x,s,y] of points) tube([[x,s,y],[x,s,y+1]],.027);
    const [[x,s],[u,v]]=[line[0],line.at(-1)];
    barriers.push([[x-.05,s-.05],[u+.05,s-.05],[u+.05,v+.05],[x-.05,v+.05]]);
  }
  fence(posts);
  fence([[-164.7,1690.26],[-163.4,1690.26],[-162.05,1690.26]]);
  // Meet the parking apron at the foot of the third flight.
  slab('path',granite,-166.66,1714.96,-165,1716,112.70);
  for (let s=1688;s<1716;s+=.5) {
    const row=t=>{
      const y=street(-159.2,t)+.056;
      return [[-165,t,y],[-161.42,t,y]];
    };
    const [a,b]=row(s),[c,d]=row(s+.5);
    face('path',brick,a,c,d,b);
    wall(granite,a,c,5);
  }
}
