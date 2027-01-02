"""Continuous movement checks for the instrumented Chromium map in verify_shuttle_tours."""

def verify_ground_walk(page, press, mobile):
    page.evaluate("__explore.jumpTo('station',{instant:true});frame()")
    press('[data-mode="walk"]')
    press('#walk-preset')
    if mobile:
        pad = page.locator('[data-walk="forward"]').bounding_box()
        session = page.context.new_cdp_session(page)
        session.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [{
            "x": pad["x"] + pad["width"]/2, "y": pad["y"] + pad["height"]/2}]})
    else:
        page.keyboard.down("ArrowUp")
    try:
        result = page.evaluate("""async () => {
          const {default: {nodes, access, edges}} = await import('./data/cuhk-walks.json', {with:{type:'json'}});
          const {default: {links}} = await import('./data/cuhk-pedestrian.json', {with:{type:'json'}});
          const {stationDrop, PLAZA_DROP} = await import('./landmarks/station-datum.js');
          if (state.stick.z && (state.stick.x !== 0 || state.stick.z !== 1))
            throw Error('Forward joystick drift');
          const p = cam.position;
          let samples = 0;
          function advance(x,z) {
            const dx = x-p.x, dz = z-p.z;
            const distance = Math.hypot(dx,dz);
            if (distance > .171) throw Error('Missed step');
            state.yaw = Math.atan2(dx,dz);
            stepWalk(distance/3.4);
            if (!(Math.hypot(x-p.x,z-p.z) < .001 && p.y >= surfaces.terrain(x,z)+walkEye(x,z)-.001))
              throw Error('Blocked or below terrain at ' + [x,z,p.x,p.y,p.z]);
            samples++;
          }
          const start = p.clone();
          stepWalk(.05);
          if (start.distanceTo(p) < .16) throw Error('Station input did not move camera');
          // Keep holding forward from the actual preset. Snapping to the
          // crossing outside B used to aim the camera along the kerb.
          for (let i=1; i<40; i++) stepWalk(.05);
          if (Math.hypot(p.x+21.46,p.z+12.67)>.08 ||
              Math.abs(12+(p.y-walkEye(p.x,p.z))/.55-5.50)>.03)
            throw Error('Missed Exit B entry gate '+p.toArray());
          // Stop at the southern gate enclosure when approaching from the interchange.
          p.set(-15,surfaces.height(-15,-7.3)+walkEye(-15,-7.3),-7.3);
          state.yaw = -Math.PI/2;
          for (let i=0; i<55; i++) stepWalk(.05);
          if (!(p.x > -22.1 && p.x < -21.6)) throw Error('Station wall ' + p.x);

          // Include the short links between the Exit B crossings and
          // boarding islands. A railing can cut one without blocking the
          // main walking route. Sample both ends and the intervening span.
          const inForecourt = ([x,z]) => x>=-24 && x<=40 && z>=-16 && z<=49;
          for (const [i,j] of edges) {
            const a = surveyToScene(...nodes[i]), b = surveyToScene(...nodes[j]);
            if (!inForecourt(a) || !inForecourt(b)) continue;
            const dx=b[0]-a[0], dz=b[1]-a[1];
            const n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.06));
            for (let k=0;k<=n;k++) {
              const x=a[0]+dx*k/n, z=a[1]+dz*k/n;
              const y=Math.max(.02-stationDrop(x,z),surfaces.height(x,z));
              if (nearWall(x,z,y,y+1.62)) throw Error('Blocked station link '+[i,j,x,z]);
            }
          }

          // From the Ming Hua Tang side, cross at the marked zebra
          // and climb the bank to the south gate of tennis courts 3–5.
          const approach = [[659,1935.3], [661.3,1925.5], [660.5,1909]]
            .map(([e,s]) => surveyToScene(e,s));
          for (const route of [approach, approach.slice().reverse()]) {
            const [x,z] = route[0];
            p.set(x,surfaces.height(x,z)+walkEye(x,z),z);
            for (let i=1; i<route.length; i++) {
              const [u,v] = route[i-1], [r,t] = route[i];
              const steps = Math.ceil(Math.hypot(r-u,t-v)/.08);
              for (let j=1; j<=steps; j++) advance(u+(r-u)*j/steps,v+(t-v)*j/steps);
            }
          }
          // CYT has 16 risers below the landing and 13 above. The
          // lobby slab below must not block the third step or the return.
          for (const x of [-5, -2.4, -7.6]) {
            const drop=stationDrop(x,48);
            p.set(x,1.64-drop,48);
            let up=0, down=0;
            for (let i=1; i<=314; i++) {
              const y=p.y;
              advance(x,48+Math.min(i,314-i)*.08);
              if (Math.abs(p.y-y)>.26) throw Error('CYT stair jump at '+p.z);
              if (p.y-y>.1) up++;
              if (y-p.y>.1) down++;
              if (i===81 && (up!==16 || Math.abs(p.y+drop-4.54)>.05)) throw Error('Missed CYT intermediate landing');
              if (i===157 && Math.abs(p.y+drop-6.88)>.05) throw Error('Missed CYT top landing');
            }
            if (up!==29 || down!==29 || Math.abs(p.y+drop-1.64)>.04) throw Error('Missed CYT steps at '+x);
          }

          // Check both Exit B lanes, the refuge, service return, car park
          // and the last stretches from hillside pavements to entrances.
          function follow(points, limit, lane = false, lowerPath = false) {
            for (const route of [points, points.slice().reverse()]) {
              const [x,z] = route[0];
              p.set(x,surfaces.height(x,z)+walkEye(x,z),z);
              for (let j=1; j<route.length; j++) {
                const [u,v] = route[j-1], [r,s] = route[j];
                const n = Math.ceil(Math.hypot(r-u,s-v)/.09);
                for (let i=1; i<=n; i++) {
                  const x=u+(r-u)*i/n, z=v+(s-v)*i/n, y=p.y;
                  advance(x,z);
                  // Check the lower entrance against its own walking face
                  // when passing under the Staff Student Centre bridge.
                  const expected = surfaces.height(x,z,Infinity,null,lowerPath ? 'bridge' : null);
                  if (Math.abs(p.y-y)>limit || Math.abs(p.y-expected-walkEye(x,z))>.04)
                    throw Error('Uneven approach at '+[x,z,y,p.y]);
                  if (lane && !Number.isFinite(surfaces.height(x,z,Infinity,'campus-roads')))
                    throw Error('Unpaved approach at '+[x,z]);
                }
              }
            }
          }
          // Follow the measured B approaches on the actual walk meshes.
          // The canopy, high-level station deck and glass fascia must not
          // mask the gate floor when walking in either direction.
          {
            const b = (u,v) => surveyToScene(603.1324+.97133*u-.23773*v,
                                            2416.5522+.23773*u+.97133*v);
            const level = (x,z) => 12+surfaces.height(x,z,-2)/.55;
            for (const [e,s,h] of [
              [608.18,2402.72,5.402], [607.28,2406.36,5.35],
              [605.92,2406.05,5.50], [603.13,2416.55,5.12], [600.44,2427.09,5.12],
              [601.74,2431.06,5.12], [602.59,2434.39,5.66], [606.68,2417.43,5.62],
              [605.02,2417.03,5.12], [601.40,2416.22,5.29], [598.19,2415.47,5.50],
            ]) {
              const [x,z]=surveyToScene(e,s), y=level(x,z);
              if (!(Math.abs(y-h)<.025) || Math.abs(walkEye(x,z)/.55-1.62)>.01)
                throw Error('Exit B floor or eye at '+[e,s,h,y]);
            }
            // Opening 7 is next to the last bakery bay. Turn onto the
            // pavement from the opening and walk past all four shops.
            const mouth=b(.17,-32.61), node=surveyToScene(...nodes[3362]);
            if (Math.hypot(mouth[0]-node[0],mouth[1]-node[1])>.02)
              throw Error('Transfer misses the shopfront entrance');
            follow([mouth,b(1.18,-32.61),b(1.18,-18),b(3.48,-17.2),b(3.48,-11)],.035);
            // Walk the low level beneath the platform. Compare each
            // footfall with the ramp profile, including segments which
            // cross the grade breaks between network vertices.
            function checkRamp(points) {
              for (const path of [points,points.slice().reverse()]) {
                const [x,z]=b(...path[0]);
                p.set(x,(level(x,z)-12)*.55+walkEye(x,z),z);
                for (let i=1;i<path.length;i++) {
                  const [a,c]=path[i-1], [u,v]=path[i];
                  const n=Math.ceil(Math.hypot(u-a,v-c)/.08);
                  for (let j=1;j<=n;j++) {
                    const old=p.y, south=c+(v-c)*j/n;
                    advance(...b(a+(u-a)*j/n,south));
                    const expected=5.62+.37*Math.max(0,Math.min(1,(-34.353-south)/4.434));
                    if (Math.abs(p.y-old)>.01 || Math.abs(walkEye(p.x,p.z)/.55-1.62)>.01 ||
                        Math.abs(12+p.y/.55-1.62-expected)>.01)
                      throw Error('Uneven passage ramp at '+[u,south,expected,12+p.y/.55-1.62]);
                  }
                }
              }
            }
            // Walk beneath each individual fitting and across the
            // threshold on the same level in both directions.
            for (const v of [-32.44,-32.98]) checkRamp([[2.2,v],[-.80,v],[-.91,v],[-2.4,v]]);
            for (const lane of [-1.26,-.96,-.59])
              checkRamp([[4,-32.61],[.17,-32.61],[lane,-32.6],[lane,-34.353],
                [lane,-38.787],[lane,-40.11]]);
            // LandsD 1000518049 → 8060 → 7979 → 8052 → 7969.
            // Pass the pier and round the inner grip to reach opening 37.
            checkRamp([[1.849,-32.188],[.570,-32.616],[-.231,-32.609],[-1.285,-32.603],
              [-1.289,-33.954],[-1.291,-34.751],[-1.298,-36.513],[-1.305,-38.388],
              [-1.306,-39.185],[-1.504,-39.704],[-1.720,-40.269]]);
            checkRamp([[-.65,-39.75],[-2.13,-39.75]]);
            for (const [u,v] of [[-1.56,-33.59],[-1.56,-35.48],[-1.56,-37.55],
                [-1.56,-38.95],[0,-36.2],[0,-37.75],[0,-39.56]]) {
              const [x,z]=b(u,v), feet=(level(x,z)-12)*.55;
              if (!nearWall(x,z,feet,feet+walkEye(x,z))) throw Error('Unprotected ramp '+[u,v]);
            }
            follow([b(1.6,-26.7),b(4.42,-15.03),b(4.42,-5.5)],.035);
            // Both sides of each divider. Count on the actual foot surfaces.
            for (const [v,count] of [[-13.5,2],[-11,2],[-3.5,3],[0,3],[3.24,3],
                                     [7.8,4],[10.1,4],[12.6,4],[14.4,4],[16.46,4]]) {
              const foot=level(...b(1.86,v));
              let rises=0, y=foot;
              for(let i=1;i<=40;i++) {
                const next=level(...b(1.86+.05*i,v));
                if (next-y>.05) {
                  rises++;
                  const rise=count===4 ? .55/4 : count===3 ? .50/3 : .13;
                  if (Math.abs(next-y-rise)>(count===2 ? .035 : .006))
                    throw Error('Exit B step height '+[v,i,next-y,rise]);
                }
                if (next<y-.01 || next-y>.175)
                  throw Error('Uneven B flight '+[v,i,y,next]);
                y=next;
              }
              if(rises!==count) throw Error('Exit B risers '+[v,rises]);
              if (count>2 && Math.abs(y-foot-(count===4 ? .547 : .504))>.015)
                throw Error('Exit B landing difference '+[v,foot,y]);
              // Approach the two southern lanes from beside the ramp,
              // passing the end of its handrail before heading south.
              const start=v>10 ? [b(.54,9.85),b(1.74,9.85),b(1.74,v)] : [b(1,v)];
              follow([...start,b(4.32,v)],count===3 ? .097 : .085);
            }
            for (const v of [0,-2.65,3.24,6.22]) {
              const approach=v===6.22 ? 7.8 : v;
              follow([b(4.4,approach),b(1.9,approach),b(0,v),b(-1.76,v),b(-7,v)],v===6.22 ? .085 : .097);
            }
            follow([b(.92,-15.8),b(.21,-10.86),b(0,0),b(.54,10.6),b(.54,17.04),
              b(.54,18.87),b(4.8,18.87)],.023);
            // Follow the continuous slope and check the level exit beside
            // the last part of the booth before turning across the ramp.
            for (const u of [.12,.58,1.06]) {
              for (const v of [17.1,17.5,18.08,18.6])
                if (!(Math.abs(level(...b(u,v))-5.67)<.005))
                  throw Error('B ramp top landing '+[u,v]);
              for (let i=0;i<=36;i++) {
                const h=level(...b(u,10.60+6.44*i/36));
                if (!(Math.abs(h-5.12-.55*i/36)<.005))
                  throw Error('B ramp profile '+[u,i,h]);
              }
            }
            // The lower lane stays below the ramp all the way to its
            // final turn. Cross each returning nosing and rejoin the apron.
            for (const u of [1.67,1.78,1.84]) {
              for (let i=0;i<=80;i++) {
                const v=14.5+i*.05+.025;
                const rises=Math.min(4,Math.max(0,1+Math.floor((v-16.70)/.35)));
                const h=level(...b(u,v));
                if (!(Math.abs(h-5.12-rises*.1375)<.006))
                  throw Error('Exit B return flight '+[u,v,h,rises]);
              }
              follow([b(u,10.4),b(u,16.60),b(u,18.6),b(4.32,18.6)],.085);
            }
            follow([b(1.78,14.32),b(1.78,17.46),b(3.71,17.46)],.085);
            // Link 150008811 describes endpoints. Its straight chord
            // intersects the final divider. Walk around either end of it.
            const footLane=[b(0,0),b(.45,9.85),b(1.74,9.85),b(1.74,14.42),b(2.1,14.42)];
            follow([...footLane,b(4.15,14.42),b(4.15,17.46),b(3.71,17.46)],.085);
            follow([...footLane,b(1.75,14.85),b(1.75,16.47),b(3.71,17.46)],.085);
            // The gaps between posts are not shortcuts through a handrail.
            for (const [u,v] of [[-5.05,.55],[2.29,5.4],[-.3,13],[2.05,-15.1],
              [2.26,-12.65],[2.8,1.75],[2.8,9.55],[2.8,13.10],[2.8,16.05],
              [-.20,13.5],[1.36,13.5],[1.36,17.20],[2.95,16.05]]) {
              const [x,z]=b(u,v), y=surfaces.height(x,z,-2);
              if(!nearWall(x,z,y,y+walkEye(x,z))) throw Error('Exit B fixture '+[u,v]);
              if (mapRuntime.route.userData.blocksExitBRail(x,z,-.50))
                throw Error('B fixture above concourse '+[u,v]);
            }
          }
          // Driveways below the Lai Ping roundabout and both halves of
          // the split approach. Test the road surface as well as movement.
          const { RED_BRIDGE_PATHS } = await import('./red-bridge.js');
          const {offset}=await import('./ma-on-shan.js');
          const project = line => line.map(([e,s]) => surveyToScene(e,s));
          // Station Piazza. Cross both edges of the old rectangular
          // station slab on the direct transfer and the LandsD aisle
          // (150008606, 150008604 and 150008576). Neither has stairs.
          follow(project([[516,2366.5],[523,2364.8],[526,2362],[531,2360],
            [536,2358],[540,2356],[546,2355],[551.5,2358]]),.065);
          follow(project([[510.36,2368.46],[517.94,2364.63],[520.51,2363.50],
            [543.55,2353.31],[552.83,2346.80],[551.09,2351.09],[549.58,2358.07],
            [550.43,2366.86],[550.71,2374.93],[555.27,2375.98]]),.085);
          for (const ids of [[69,2117,2118],[2483,2484,2121,2122],
            [2115,2116,2117,2118,2119,2120,2121,2122,2123,2124,1286]]) {
            follow(project(ids.map(i=>nodes[i])),.135);
          }
          // Exit A to the works meeting point and the upper InnoPort
          // entrance, then both aisles and the lower reception walk.
          follow(project([2123,2124,1286,1285,1284,4318,4319,4320,4321,4322,4323]
            .map(i=>nodes[i])),.067);
          follow(project([[504.5,2405.2],[522,2402.3],[534.8,2400.2],[538.7,2401.1],
            [541,2404.6],[542.8,2416.1],[533.6,2417.6],[507.3,2422]]),.055,true);
          follow(project([[533.6,2417.6],[542.8,2450.5],[542.8,2416.1]]),.055,true);
          follow(project([[521.52,2464.76],[530.52,2462.09],[533.33,2461.28],
            [529.72,2448.67],[528.06,2449.14]]),.105);
          follow(project([[529.33,2447.32],[532.89,2446.31],[538.5,2444.7]]),.085);
          for (const [e,s,h] of [[498.1,2367.4,6.2],[504.5,2405.2,5.86],
            [507.3,2422,6.98],[510,2441.8,9.21],[533.6,2417.6,5.60],
            [542.8,2450.5,5.39],[528.06,2449.14,5.50]]) {
            const [x,z]=surveyToScene(e,s);
            const y=surfaces.height(x,z);
            if (Math.abs(12+y/.55-h)>.09 || Math.abs(walkEye(x,z)/.55-1.62)>.01)
              throw Error('InnoPort elevation or camera '+[e,s,y]);
          }
          // The middle parking bank and the triangular area at the south
          // bend used to be gaps between independently raised road decks.
          for (const [e,s] of [[520,2397],[521,2409],[531,2410],[540,2429],[548,2450]]) {
            const [x,z]=surveyToScene(e,s);
            const gap=surfaces.height(x,z,Infinity,'campus-roads')-surfaces.terrain(x,z);
            if (!(gap>0 && gap<.15)) throw Error('Missing or raised parking '+[e,s,gap]);
          }
          // Keep station paving out of the last two parking spaces and
          // the raised reception path clear across the whole bay depth.
          for (const [e,s,h] of [[549,2458,5.39],[549,2455.5,5.39],[547.7,2464,5.39],
            [534.3,2445.87,5.50],[537.6,2444.92,5.50]]) {
            const [x,z]=surveyToScene(e,s);
            if (Math.abs(12+surfaces.height(x,z)/.55-h)>.025)
              throw Error('InnoPort parking edge or entrance path '+[e,s]);
          }
          // Station Piazza to the open end of the lookout, then along
          // the ramp past both folds in the wall above the parked cars.
          follow(project([[550.9,2382.8],[505,2383.9],[505,2390.4],
            [511,2390.3],[526,2389.6],[540.8,2388.96],[542.45,2389]]),.105);
          follow(project([[517,2373.3],[517.9,2378.9],[518.1,2383.6]]),.095);
          // Cross below the open eastern span between the wall and columns.
          follow(project([[538.6,2386.55],[538.6,2388.95],[545,2388.95]]),.10,false,true);
          follow(project([[538.6,2386.55],[538.6,2391.65]]),.10,false,true);
          for (const [e,s] of [[540.35,2387.90],[541,2389.84]]) {
            const [x,z]=surveyToScene(e,s);
            const floor=surfaces.height(x,z,Infinity,null,'bridge');
            if (!nearWall(x,z,floor,floor+walkEye(x,z))) throw Error('Missing lookout column '+[e,s]);
          }
          // The stone characters stand outside the mesh. Walk around
          // the plinth and through the small south gate to the red apron.
          follow(project([[510.6,2355.4],[509.5,2350],[513,2349],
            [534,2344],[534,2340],[523,2325],[516,2324],[516,2310]]),.08);
          // Cross the vehicle gate between the folded leaves.
          follow(project([[550,2330],[547.6,2328.7],[545.3,2327.5]]),.1);
          for (const [e,s,h] of [[506.5,2390,5.94],[519,2390,7],[531,2389,7.8],
            [541,2389,7.86],[509.1,2347.92,5.12],[516,2310,5.26]]) {
            const [x,z]=surveyToScene(e,s);
            if (Math.abs(12+surfaces.height(x,z)/.55-h)>.055 || Math.abs(walkEye(x,z)/.55-1.62)>.015)
              throw Error('Lookout or stadium elevation '+[e,s,12+surfaces.height(x,z)/.55]);
          }
          for (const [e,s] of [[543,2389],[531,2387.78],[520,2393.84],
            [539.85,2387.41],[539.85,2390.54],[509.1,2342.86],[533,2341.4],[546.5,2331]]) {
            const [x,z]=surveyToScene(e,s), floor=surfaces.height(x,z);
            if (!nearWall(x,z,floor,floor+walkEye(x,z))) throw Error('Missing fence '+[e,s]);
          }
          if (!solidWall(509.1,2347.92,.22)) throw Error('Missing sculpture plinth');
          // Campus-side station, surveyed coordinates and local metres at A.
          // Use the actual curved deck to walk all the way between C and D.
          {
            const local = (x,z) => [558+x*Math.cos(.316)-z*Math.sin(.316),
              2372.8+x*Math.sin(.316)+z*Math.cos(.316)];
            const track = railLine.filter(p=>p.z>=-116);
            const deck = i => {
              const p=track[i];
              return [p.x-3.61*Math.cos(p.yaw),p.z+3.61*Math.sin(p.yaw)];
            };
            const approach=[[636.2,2193.2],[639.1,2196.3],[632.9,2208.6],[633.089,2215.195]];
            follow(project([[554.8,2370.7],local(-4,4.65),local(-1,4.65),local(8,4.65)]),.06);
            follow(project([[555.1,2368.9],local(-1.1,-8),local(.91,-7.5)]),.06);
            follow([...project([local(.91,-4.82),local(.91,-14.5),local(1.03,-18),
              local(1.03,-28),local(4.7,-33.42),local(14,-32.78),local(22,-32.78),
              local(25,-32.78)]),deck(41)],.13);
            follow(project([local(-.68,-7.5),local(-.68,-17),local(-1.05,-26),local(-1.05,-29)]),.13);
            follow(project([local(-1.1,-8),local(3.97,-8),local(3.97,-15.1)]),.06);
            follow(project([local(4,-19.4),local(4,-29),local(4.7,-33.42)]),.06);
            follow(project([[551.5,2358],[553.1,2352],[556.7,2347.6],local(-5.3,-37),
              local(-1,-37),local(1,-37),local(1,-28)]),.13);
            follow(Array.from({length:40},(_,i)=>deck(41-i)),.08);
            follow([...project([...approach,[633.465,2218.746],[634.562,2219.616],
              [635.864,2220.647],[637.384,2221.851],[642.087,2225.577],
              [644.165,2227.222],[645.615,2228.371]]),deck(2)],.13);
            follow([...project([...approach,[631.16,2220.046],[625.517,2228.78],
              [628.652,2231.264],[634.645,2223.699],[635.428,2224.32],[640.132,2228.046],
              [642.209,2229.691],[643.659,2230.84]]),deck(3)],.025);
            // The unpaid aisle and its turn towards B stay on the same
            // level. Ignore the platform and canopy above this route.
            for (const [e,s] of [nodes[3361],nodes[3362],[611,2391],[611,2403]]) {
              const [x,z]=surveyToScene(e,s);
              const level=12+surfaces.height(x,z,(6-12)*.55)/.55;
              if (Math.abs(level-5.60)>.06 || Math.abs(walkEye(x,z)/.55-1.62)>.01)
                throw Error('Transfer floor or eye height '+[e,s,level,walkEye(x,z)/.55]);
            }
            // Independent LandsD controls on the B apron, between the
            // stands and at CYT. Sample the paving below any shelter.
            for (const [e,s,h] of [[607.7,2417.7,5.64],[604.2,2432.1,5.63],
              [621.8,2447.4,5.80],[605.8,2467.6,5.86],[614.8,2482.6,6.08],
              [624.9,2502.7,6.33],[634.2,2520.2,6.57]]) {
              const [x,z]=surveyToScene(e,s);
              const level=12+surfaces.walk(x,z,(h-12)*.55)/.55;
              if (!(Math.abs(level-h)<.15)) throw Error('Interchange level '+[e,s,h,level]);
            }
            // A walk can be continuous but still sit on the wrong datum.
            // Check the absolute forecourt, every tread and the P1 sill.
            const atD = (x,z) => {
              const p=track[2], c=Math.cos(p.yaw), s=Math.sin(p.yaw);
              return 12+surfaces.height(p.x+.55*(x*c+z*s),p.z+.55*(z*c-x*s))/.55;
            };
            for (const [e,s] of approach.slice(1)) {
              const h=12+surfaces.height(...surveyToScene(e,s))/.55;
              if (Math.abs(h-10.5)>.03) throw Error('Exit D approach '+[e,s,h]);
            }
            for (const z of [-1.35,.1,1.8]) {
              for (let i=0;i<=6;i++) {
                const h=atD(-22.6+(i-.5)*.332,z);
                if (Math.abs(h-(10.5+.14*Math.min(5,i)))>.01)
                  throw Error('Exit D tread '+[i,z,h]);
              }
            }
            for (const x of [-18,-13,-10.6,-9]) {
              if (Math.abs(atD(x,.1)-11.20)>.01) throw Error('Exit D to P1 '+x);
            }
            const feet = z=>surfaces.height(...surveyToScene(...local(.91,z)));
            if (Math.abs(12+feet(-7.5)/.55-5.60)>.03) throw Error('Exit C plaza elevation');
            if (Math.abs(12+feet(-28)/.55-11.10)>.03) throw Error('Exit C concourse elevation');
            let rises=0;
            for (let i=0;i<75;i++) {
              const z=-10.6-.05*i;
              if (feet(z-.05)-feet(z)>.045) rises++;
            }
            if(rises!==10) throw Error('Exit C first flight '+rises);
          }
          const bankRoute = links.find(l=>l.id==='place-47-bank').nodes;
          const hillRoute = links.find(l=>l.id===696387734).nodes;
          // Test the two road levels, both eastern entrance stairs and
          // the separate service approaches through the covered lane.
          for (const route of [
            [2948,4539,4540,4541],[4039,4270,4542,4543],[4037,4214],
            [4040,4271],[4042,4262],[4037,4199],[3814,4545],[3816,4544],
            [1070,3810,3811,3812,3813,3814,3815,4041,3816,3817,3818,2949],
            [428,2948,63,2949,4143,4144,2950,2951,2952,2953,378],
            [428,429,430,431,432,433,4039,434,435,436,437,438,4040,439,4036,4037,4038],
            [61,62,...hillRoute],bankRoute,
          ]) follow(project(route.map(i=>nodes[i])),.14);
          // Climb the three short treads onto the landing at Hui,
          // then descend the parallel ramp back to the service lane.
          follow(project([[322.831,2264.832],nodes[4543],nodes[4542],[330.37,2277.218]]),.14);
          // Walk both ways between Pond Crescent, the two Pommerenke
          // doors, the first-floor bridge and the library porch.
          const {forecourt,garden:libraryReturn,hillside} = await import('./landmarks/moore-site.js');
          for (const line of [
            [1976,1975,1974,1973,2945,1514,1515,1516,1517,1518,1519],
            [1519,2460,2459,2458,2457,1338], [2459,2461,2462],
            [1974,3709,3708,3707], [3708,3710], [2910,3998,3999],
            [3999,[424.2,2086.65],...forecourt],
            [[413.95,2096.15],...libraryReturn,[462,2038],[467,2041.8],[472,2040],1974],
            hillside, [[462,2032],[459.2,2027.1],[454.6,2022.5]],
            [1515,[472.6,2013.1],[470.2,2010.6],[463,2003],[459.2,2006.9],
              [451.7,1998.3],[449.22,2000.78]],
          ]) follow(project(line.map(p=>Array.isArray(p)?p:nodes[p])),.15);
          for (const [node,level] of [[3999,13.8],[3707,11.15],[3710,11.15],
            [2945,13.36],[1516,15.02],[1519,15.23]]) {
            const [x,z]=surveyToScene(...nodes[node]);
            if (Math.abs(surfaces.height(x,z)/.55+12-level)>.18)
              throw Error('Court elevation at '+node);
          }
          // Standing on the plaza over the driveway and entering from
          // below must select independent surfaces at the same point.
          {
            const [x,z]=surveyToScene(479.05,2045);
            if (Math.abs(surfaces.walk(x,z,(7.62-12)*.55)/.55+12-7.62)>.03 ||
                Math.abs(surfaces.height(x,z)/.55+12-11.08)>.03) throw Error('Garage crossing');
          }
          // Philosophy Path, the island, all four pavilion entrances and
          // both sides of the circular east-bank structure.
          const {PAVILION_PATHS} = await import('./landmarks/lake-pavilion.js');
          const {EAST_PATHS} = await import('./landmarks/lake-east.js');
          for (const trail of [
            [1997,1998,1999,1994],
            [1987,2001,2002,2003,2004,2005,1988],
            [1990,2000,807,806,805,798,804,803,802],
            [1990,1991,1992,1993,1994,1995,1996,1989,1988,1987,1986,1985],
            [800,801,2937,2017],
            [1467,1468,1469,1470],
            [1977,1978,1979,1980,1981,820],
            [798,799,3187,1985,2026,2027,2028,2029,2030,808,809,810,811,812],
            [812,813,814,815,816,817,818,819,820,821,800,1470],
            links.find(l=>l.id===230397274).nodes,
            links.find(l=>l.id===475648091).nodes,
            links.find(l=>l.id===923320398).nodes,
          ]) follow(project(trail.map(i=>nodes[i])),.135);
          follow(project([[533.9,2068.1],[534.19,2065.30]]),.115);
          follow(project([[614.66,2201.3],[612.23,2199.92]]),.115);
          for (const [i,level] of [[1997,13.32],[1467,10.68],[1977,9.99],[820,4.57],[809,3.99]]) {
            const [x,z]=surveyToScene(...nodes[i]);
            if (Math.abs(surfaces.height(x,z)/.55+12-level)>.1 || Math.abs(walkEye(x,z)/.55-1.62)>.01)
              throw Error('Wrong lake level or eye height at '+i);
          }
          follow(project([nodes[809],[571.05,2163.45]]),.06);
          follow(project([nodes[810],[573.45,2140.3]]),.06);
          follow(project([nodes[820],[514.7,2093.3]]),.115);
          for(const line of [...PAVILION_PATHS,...EAST_PATHS]) follow(project(line),.115);
          for(const [e,s] of [[542,2138],[455,2140],[570,2224]]) {
            const [x,z]=surveyToScene(e,s);
            p.set(x,surfaces.height(x,z)+walkEye(x,z),z);
            if(tryWalk(p,p.clone())) throw Error('Walked into open lake at '+[e,s]);
          }
          // Both kerbs, the service entrance and the through route behind
          // UC Down. A height discontinuity can occur on just one side.
          const unitedRoad = [[46,1647],[60.1,1644.8],[79.1,1643.5],[92.6,1643.2],[104,1643.3],
            [115.7,1643.2],[123.4,1641.6],[130.5,1636.5],[141,1627.1],[151.4,1617.9],[157.3,1614.4],[164,1611.6]];
          const crescent = [[60.1,1644.8],[57.3,1630.3],[57.3,1614],[57.2,1589],[57.2,1575]];
          for (const road of [unitedRoad, crescent]) {
            follow(project(road),.15,true);
            for (const d of [-4.8,-4.35,4.35,4.8]) follow(project(offset(road,d)),.15);
          }
          follow(project([[78,1650.5],[94,1650.4]]),.1);
          follow(project([[102,1648.8],[84,1650.4],[64,1650.2],[63,1653.5]]),.15);
          for (const [e,s] of [[98,1649.9],[93.3,1652],[105,1668.62]]) {
            const [x,z] = surveyToScene(e,s), feet=surfaces.height(x,z);
            if (!nearWall(x,z,feet,feet+walkEye(x,z))) throw Error('United barrier missing at '+[e,s]);
          }
          if (walkEye(...surveyToScene(85,1651.5)) > 1.63*.55) throw Error('UC Down eye height');
          // LandsD 150007428 stays on the crest. Only the stair fork
          // descends the rock cutting. Also check the path past the Cascade.
          for (const id of [230085262,136991777,746662482]) {
            const line=links.find(link=>link.id===id).nodes.map(n=>nodes[n]);
            const margin = id === 136991777 ? .45 : .6;
            for (const d of [-margin,0,margin]) follow(project(offset(line,d)),.15);
          }
          for (const [e,s,level] of [[63.9,1650.2,138.2],[105,1667.8,138.5],[138,1659.55,138.65]]) {
            const [x,z] = surveyToScene(e,s);
            const y = surfaces.height(x,z);
            if (Math.abs(y/.55+12-level)>.25 || y-surfaces.terrain(x,z)>.25)
              throw Error('Unsupported United terrace at '+[e,s,y]);
          }

          // Model regression, including the estimated flights under trees.
          // Count the actual walking surface drops, excluding graded links.
          const risers = [14,11,13,15,24,0,0,9,0,30,6,9,8,15,28,2];
          for (const [index,count] of risers.entries()) {
            const start = 713 + index;
            const [a,b]=surveyToScene(...nodes[start]), [c,d]=surveyToScene(...nodes[start===728 ? 4497 : start+1]);
            const length=Math.hypot(c-a,d-b)/.55, n=Math.ceil(length/.04);
            let previous=surfaces.height(a,b);
            const drops=[];
            for (let i=1;i<=n;i++) {
              const y=surfaces.height(a+(c-a)*i/n,b+(d-b)*i/n);
              if (previous-y>.06) drops.push(length*i/n);
              previous=y;
            }
            if (drops.length!==count) throw Error('United stair profile '+[start,drops.length]);
            if (start===713 && drops[0]<5) throw Error('Step on the crest apron');
            if (start===725 && drops.at(-1)-drops[0]<2) throw Error('Compressed treads on the return');
            if (start===727 && (drops[14]-drops[13]<1.6 || drops[14]-drops[13]>1.8))
              throw Error('Missing rest between the two fourteen-riser flights');
          }
          for (const [e,s] of [[-36.75,1689.15],[-36.75,1690.45],[59.7,1652.16],[65.5,1654.65],
                                [-43.8,1692.3],[-43.8,1700.4]]) {
            const [x,z]=surveyToScene(e,s), feet=surfaces.height(x,z);
            if (!nearWall(x,z,feet,feet+walkEye(x,z))) throw Error('United guard missing at '+[e,s]);
          }
          // Stay on Central Avenue below the Lee Shau Kee bridge, past
          // both arms of Library Boulevard and across New Asia Road.
          const avenue = [[-66,1695.94],[-54,1695.7],[-43,1696.4],[-32.2,1697.6],[-15.1,1697.3],
            [26.5,1697.1],[76,1696.4],[121,1695.85],[149,1695.8],[172.2,1696.2],[193,1696]];
          follow(project(avenue),.15,true,true);
          for (const d of [-4.35,4.35]) follow(project(offset(avenue,d)),.16,false,true);
          for (const [e,s,level] of [[-42.9,1697.3,105.75],[5.5,1697.2,103.1],
            [105,1696.05,101.5],[172.2,1696.2,100.5]]) {
            const [x,z]=surveyToScene(e,s);
            const h=surfaces.height(x,z,Infinity,'campus-roads')/.55+12;
            if (!Number.isFinite(h) || Math.abs(h-level)>.15)
              throw Error('Central Avenue road level '+[e,s,h]);
          }
          // The two kerb rails are continuous below the steps. Take
          // the marked crossing to the east, then turn into Library Boulevard.
          follow(project([728,4497,4498,4499,4500,4501,4502,4503,4504,4505,156].map(i=>nodes[i])),.15);
          follow(project([nodes[4497],[-52,1690.4]]),.15);
          for (const id of [217711329,230238509])
            follow(project(links.find(link=>link.id===id).nodes.map(n=>nodes[n])),.15);

          // Library Boulevard falls towards Cho Yiu Hall. Check the
          // asphalt independently of the walking face at each crossing.
          for (const e of [-28,-17])
            follow(project([[e,1710],[e,e===-28 ? 1755 : 1790]]),.13,true);
          // Follow both pavements across the three building approaches.
          for (const e of [-32.3,-12.05]) {
            follow(project([[e,1756.25],[e,1709.5]]),e===-12.05 ? .105 : .08);
            for (let s=1709.5; s<=1756.25; s+=.25) {
              const [x,z]=surveyToScene(e,s);
              const footway=surfaces.height(x,z,Infinity,'campus-sidewalks');
              if (!Number.isFinite(footway) || Math.abs(surfaces.height(x,z)-footway)>.05)
                throw Error('Uneven Library Boulevard pavement at '+[e,s]);
            }
          }
          // LandsD 150007472 returns behind the planted verge, with
          // 150007506 on the street side.
          follow(project([[-33.95,1709.47],[-33.93,1716.01],[-41.73,1716.01],
            [-41.21,1764.62],[-33.52,1764.94],[-32.56,1754.86],[-32.07,1716.02],
            [-33.93,1716.01]]),.1);
          follow(project([[-28,1731.6],[-41.1,1731.5]]),.12);
          // Both sides of Lee Shau Kee and Leung Kau Kui. Include the
          // parking lane and the join to the covered west gallery.
          for (const id of ['place-32','place-32-east','place-37','place-37-east']) {
            const link=links.find(l=>l.id===id);
            follow(project(link.nodes.map(i=>nodes[i])),.112);
          }
          follow(project([[-86.7,1725.7],[-74.4,1725.7],[-74.5,1731.8],[-68.9,1731.8]]),.12);
          follow(project([[-151.2,1696],[-159.2,1695.8],[-159,1683.7]]),.11);
          // The east walk lies behind the planters and turns inland
          // to Tin Ka Ping. The adjacent road is a distinct surface.
          follow(project([[-11.9,1709.62],[-12,1724.38],[-12.06,1739.74],[-12.12,1757.36],
            [-12,1763.5]]),.12);
          follow(project([[-17,1740.4],[-12.06,1739.74],[-9.4,1739.74]]),.12);
          for (const s of [1709.5,1754.7])
            follow(project([[-32.5,s],[-12.05,s]]),.15);
          for (const [e,s,level] of [[-28,1710,103.64],[-17,1710,103.43],[-28,1740,100.62],
            [-17,1740,100.63],[-28,1754.7,99.15],[-17,1754.7,99.15],[-17,1790,95.62]]) {
            const [x,z]=surveyToScene(e,s);
            const road=surfaces.height(x,z,Infinity,'campus-roads');
            if (!Number.isFinite(road) || Math.abs(road/.55+12-level)>.3 || surfaces.height(x,z)-road>.1)
              throw Error('Library Boulevard road level '+[e,s,road/.55+12]);
          }
          // Count the actual walking edges, so terrain or another path
          // covering a lower tread cannot pass the geometry-only check.
          function countRises(line,expected) {
            const [[x,z],[u,v]]=project(line);
            const n=Math.ceil(Math.hypot(u-x,v-z)/.018);
            let last=surfaces.height(x,z), rises=0;
            for (let i=1;i<=n;i++) {
              const h=surfaces.height(x+(u-x)*i/n,z+(v-z)*i/n);
              if (h-last>.055) rises++;
              last=h;
            }
            if (rises!==expected) throw Error('Stair count '+[line,rises,expected]);
            follow(project(line),.105);
          }
          // Check the modelled flights independently of the route data.
          // The Leung entrance path comes from the end of the guard.
          // Test the turn as well as the separate flights on each arm.
          for (const s of [1693.75,1695.5,1697.25])
            countRises([[-165.72,s],[-168,s]],5);
          countRises([[-165.86,1691.45],[-165.86,1693]],2);
          const portico=(u,v)=>[-157.72+.935*u-.354*v,1654.2+.354*u+.935*v];
          countRises([portico(2.62,3.1),portico(2.62,0)],3);
          countRises([portico(2.62,0),portico(.56,0)],5);
          follow(project([portico(4.9,3.15),portico(2.62,3.15),portico(2.62,0),portico(.56,0)]),.105);
          countRises([[-165.83,1704.86],[-165.83,1701.5]],9);
          countRises([[-165.83,1709.4],[-165.83,1706.98]],6);
          countRises([[-165.83,1714.3],[-165.83,1710.5]],7);
          follow(project([[-165.86,1695.5],[-165.86,1714.3],[-159.3,1714.3]]),.105);
          for (const e of [-13,-12.05,-11.35])
            countRises([[e,1755],[e,1717]],23);
          for (const s of [1708.85,1710.31,1711.5])
            countRises([[-34.4,s],[-42.32,s]],10);
          // The lower edge of the wide flight intersects a sloping plaza.
          for (const [s,count] of [[1768.17,5],[1772.17,9],[1776.17,13]])
            countRises([[-37.4,s],[-44,s]],count);
          follow(project([[-33.53,1764.92],[-36.6,1773.3],[-39.7,1772.9],[-44.4,1772.9]]),.105);
          // The upper flights run under the south wing. Check both
          // sides of the stair, the middle landing and the lower bay.
          for (const s of [1771.84,1773.7,1776]) {
            countRises([[-44.3,s],[-49.43,s]],15);
            countRises([[-49.43,s],[-54.26,s]],13);
          }
          follow(project([[-43.8,1769.6],[-54.12,1769.6]]),.105);
          // The former Tin Ka Ping approach climbed over eight metres
          // between the carriageway and the west entrance.
          follow(project([nodes[4012],nodes[4192]]),.12);
          const tinKaPing = [4012,4192].map(i=>surfaces.height(...surveyToScene(...nodes[i])));
          if (Math.abs(tinKaPing[1]-tinKaPing[0])>.55)
            throw Error('Tin Ka Ping west entrance level '+tinKaPing);

          // Both sides of the planted island, then across the broad
          // eastward climb and along the terrace behind the library.
          follow(project([[-12,1758],[-12,1763.5],[51,1763.5],[52,1768],[110.5,1768]]),.15);
          follow(project([[-12,1776.4],[50,1776.4],[52,1768]]),.15);
          for (const s of [1762,1775]) follow(project([[52,s],[64,s]]),.15);
          follow(project(links.find(link=>link.id===192060068).nodes.map(i=>nodes[i])),.15);
          for (const [e,s,level] of [[53,1768,97.46],[62,1768,99.9],[31.7,1800.2,94.4],[36.2,1778.1,97.47]]) {
            const h=surfaces.height(...surveyToScene(e,s))/.55+12;
            if (!Number.isFinite(h) || Math.abs(h-level)>.35)
              throw Error('Cho Yiu approach level '+[e,s,h]);
          }
          // Check the walk up and down alongside each wall-mounted
          // rail, as well as the full-width turn in front of the ends.
          for (const s of [1760,1776.4]) follow(project([[52,s],[64,s]]),.12);
          follow(project([[52.2,1760.99],[52.27,1768.48],[52.38,1778.69]]),.12);
          // Measure the completed mesh at five offsets, including the
          // landing. Counting only the declared steps misses buried risers.
          for (const s of [1760,1762,1768.3,1775,1776.4]) {
            const rises=[];
            let y=surfaces.height(...surveyToScene(54,s));
            for (let i=1;i<=200;i++) {
              const e=54+i*.04;
              const next=surfaces.height(...surveyToScene(e,s));
              if (next-y>.055) rises.push(e);
              y=next;
            }
            if (rises.length!==14 || Math.abs(rises[7]-rises[6]-1.57)>.06)
              throw Error('Library garden steps or landing '+[s,rises]);
          }
          for (const [e,s] of [[-22.5,1730],[-36,1719],[-36,1741],[-14,1744],[-9.9,1729],[-22.4,1758],
            [-3.1,1769],[15,1765.5],[62.5,1778.25],[57,1779.28],[73.5,1761.6],[54.95,1759.36],[58,1776.8],[60.8,1759.62]]) {
            const [x,z]=surveyToScene(e,s), feet=surfaces.height(x,z);
            if (!nearWall(x,z,feet,feet+walkEye(x,z))) throw Error('Missing planter or stair wall '+[e,s]);
          }
          // All three paths share the Mall level. A high, flat deck can
          // still pass the movement test while creating false staircases.
          for (const e of [69.5,90.6,110.5]) {
            follow(project([[e,1750],[e,1780]]),.12);
            for (const s of [1750,1758,1768,1780]) {
              const h=surfaces.height(...surveyToScene(e,s))/.55+12;
              if (!Number.isFinite(h) || Math.abs(h-(s===1780 ? 99.6 : 99.95))>.35)
                throw Error('University Mall terrace level '+[e,s,h]);
            }
          }

          // The two north approaches meet on 7/F above the G/F doors.
          // A single flat building pad can leave either approach buried.
          for (const [e,s,level] of [[473.42,1637.49,134.35],
              [486.2,1715.6,94.35],[488.7,1724.7,93.34],[555.7,1522.6,140.8],[552.75,1518.5,140.8]]) {
            const [x,z]=surveyToScene(e,s), h=surfaces.height(x,z)/.55+12;
            if (!Number.isFinite(h) || Math.abs(h-level)>.09 || Math.abs(walkEye(x,z)/.55-1.62)>.01)
              throw Error('Incorrect entrance or eye height '+[e,s,h,walkEye(x,z)]);
          }
          for (const approach of [
            [1618,4459,4535,4536,4460,4537,4538,4461,1619,4273].map(i=>nodes[i]),
            [1618,4533,4254].map(i=>nodes[i]),
            [1846,1845,4253,4254].map(i=>nodes[i]),
            [121,4534,4532].map(i=>nodes[i]),
            [3826,4532].map(i=>nodes[i]),
            [[537.79,1528.61],nodes[4368],nodes[4367],nodes[4369]],
          ]) for (const d of [-.32,0,.32]) follow(project(offset(approach,d)),.11);

          // The narrow, recessed 7/F side stair has two lanes.
          const mmwPoint = (x,z) => [473.77-(6*x+z)/Math.sqrt(37),1639.69+(x-6*z)/Math.sqrt(37)];
          const {mongStairPoint:stair} = await import('./landmarks/mong-hillside.js');
          for (const x of [-.55,.55]) {
            const toe=stair(x,1.15), turn=stair(x,-3.15), top=stair(x,-7.10);
            countRises([toe,turn],10);
            countRises([turn,top],11);
            follow(project([toe,top]),.105);
          }
          // Compare the two treads picked in the LandsD panorama, the
          // intermediate landing and the upper sill at the rotated stair.
          for (const [z,level] of [[-.98,134.99],[-2.10,135.63],[-3.15,135.95],[-7.1,137.71]]) {
            for (const x of [-.55,.55]) {
              const pt=surveyToScene(...stair(x,z));
              if (Math.abs(surfaces.height(...pt)/.55+12-level)>.01)
                throw Error('Side stair level '+[x,z,level]);
            }
          }
          const hill=nodes.slice(4374,4386);
          for (const p of hill) {
            if (Math.abs(walkEye(...surveyToScene(...p))/.55-1.62)>.001)
              throw Error('Changing eye height on the Grace Tien approach');
          }
          for (const d of [-.30,.30]) follow(project(offset(hill,d)),.105);
          // The centre rails break at the landing so either lane can
          // reach the opposite flight without walking through a post.
          follow(project([stair(-.55,-3.15),stair(.55,-3.15)]),.01);
          countRises([mmwPoint(-9.47,4.7),mmwPoint(-9.47,.55)],0);
          countRises([mmwPoint(0,4.1),mmwPoint(0,1.2)],2);
          for (const [e,s] of [stair(0,-1),stair(0,-5),mmwPoint(-8.91,2.75),
              mmwPoint(-10.03,2.75),[516.5,1697.7],[509,1706.85],
              [516.22,1697.82],[516.82,1697.55],[514.8,1698.93],[522.7,1695.5],
              [528,1692.35],[542,1688.86],[547,1684.5]]) {
            const [x,z]=surveyToScene(e,s), feet=surfaces.height(x,z);
            if (!nearWall(x,z,feet,feet+walkEye(x,z))) throw Error('Walk through railing '+[e,s]);
          }
          // Approach the sill from the service apron and return. The
          // maintenance flight has no public connection through its gate.
          follow(project([[513,1705.5],[515,1701.3],[516.72,1698.2]]),.115);
          // The two map sheets meet just above the turn north of House 3.
          // The old interpolation put the road on top of the lower crag.
          const {VILLAGE_LANE}=await import('./landmarks/mong-hillside.js');
          const villageLane=VILLAGE_LANE.slice(0,12).map(([e,s])=>[e,s]);
          for (const d of [-.55,0,.55]) follow(project(offset(villageLane,d)),.105,true);
          for (const [e,s,level] of [[518,1702,91.76],[533,1695.6,91.94],
              [552,1687.5,92.22],[562.2,1679.9,92.44],[578.7,1654.2,92.85]]) {
            const [x,z]=surveyToScene(e,s), h=surfaces.height(x,z)/.55+12;
            if (!Number.isFinite(h) || Math.abs(h-level)>.23 || Math.abs(walkEye(x,z)/.55-1.62)>.001)
              throw Error('Village Path level '+[e,s,h,walkEye(x,z)/.55]);
          }
          // Walk between the two blue barriers onto the service apron.
          follow(project([[512,1706.6],[511.3,1703.4],[510,1702.1]]),.115);
          const [px,pz]=surveyToScene(511.3,1703.4);
          if (!Number.isFinite(surfaces.height(px,pz,Infinity,"path"))) throw Error("Missing service paving");
          // Spot levels in metres above HKPD. Test the finished geometry,
          // including the two edges of the clinic loop and its riser faces.
          const {CLINIC_PATH,CLINIC_SIDE}=await import('./landmarks/clinic-site.js');
          const clinicLoop=CLINIC_PATH.map(([e,s])=>[e,s]);
          for (const [e,s,level] of [[542,1750,72.98],[566,1741.4,72.81],[593.6,1736.4,72.81],
            [610,1717.1,72.89],[624.5,1701.5,72.46],[594.2,1744.6,72.91],[555.07,1770.06,69.88]]) {
            const h=surfaces.height(...surveyToScene(e,s))/.55+12;
            if (!Number.isFinite(h) || Math.abs(h-level)>.105)
              throw Error('Clinic level '+[e,s,h]);
          }
          for (const [a,b,n] of [[2,1,8],[4,3,5],[7,6,6],[10,11,18]]) {
            const [e,s]=clinicLoop[b], [u,v]=clinicLoop[a];
            const past=[e+(e-u)*.04,s+(s-v)*.04];
            countRises([[u+(u-e)*.025,v+(v-s)*.025],past],n);
          }
          const sideDoor=CLINIC_SIDE.map(([e,s])=>[e,s]);
          countRises([sideDoor[0],sideDoor[3]],3);
          countRises([sideDoor[3],sideDoor[6]],7);
          for (const route of [[449,3836,1157,1158],[452,1158,1159,1160,1161,1162,1163],
              [4022,4194],[3195,4022,3196,3197,3198,3199,3200]])
            follow(project(route.map(i=>nodes[i])),.13);
          for (const point of [...clinicLoop,...sideDoor,[594.2,1744.6],[174,1825.2],[214.22,1836.45],[287.2,1830.3],[291.4,1845],[316.75,1836.5]]) {
            if (Math.abs(walkEye(...surveyToScene(...point))/.55-1.62)>.001)
              throw Error('Clinic or University Avenue eye height '+point);
          }
          // Walk in both directions, including off-centre approaches to turns.
          for (const d of [-.32,0,.32]) {
            follow(project(offset([451,452,453,454,455,456,457,3345,3346,3347,3348,3349,4530].map(i=>nodes[i]),d)),.12);
            follow(project(offset(clinicLoop,d)),.11);
            follow(project(offset(sideDoor,d)),.11);
            follow(project(offset([[166.1,1831.33],[167.74,1829.91],[174.16,1825.28],[176.32,1825.28]],d)),.11);
            follow(project(offset([[214.22,1836.45],[214.90,1833.35],[214.90,1826.53],[214.04,1823.03],[214.04,1817.1],[213.78,1814.36],[213.78,1792.22],[210.5,1792.22]],d)),.11);
            follow(project(offset([[214.88,1826.18],[215.9,1824.12],[215.9,1818.8]],d*.5)),.11);
            follow(project(offset([[291.4,1854],[291.4,1830.3],[278.8,1830.3]],d)),.11);
            follow(project(offset([757,4531,1056,1057,1058,1059,525].map(i=>nodes[i]),d)),.11);
            follow(project(offset([[288.6,1816.1],[299.8,1816.2],[304,1816.2],[312,1828.9],[316.75,1836.5],
              [314.15,1839.1],[310.3,1839],[306.2,1841.95],[302.5,1844.35]],d)),.11);
          }
          const museumRun=id=>links.find(l=>l.id===id).nodes.map(i=>nodes[i]);
          // Both sides of the east turn and its oblique join to Chapel Road.
          const chapelSpur = [...museumRun(1442185678), ...museumRun(1442185679).slice(1)];
          for (const d of [-.6,0,.6]) follow(project(offset(chapelSpur,d)),.12);
          // Approach from the street, cross the lawn and walk under
          // the balcony. Both return flights overlap the ones below.
          const {chapelPoint}=await import('./landmarks/chapel-site.js');
          const chapelPos=([u,v])=>surveyToScene(...chapelPoint(u,v));
          for (const d of [-.3,0,.3]) follow(project(offset(museumRun('place-52'),d)),.12);
          // Walk from both kerb openings to the far end of each apron.
          follow([[-11.5,24.8],[-11.5,11.25]].map(chapelPos),.11);
          follow([[28,21],[26,17.5],[22,18.2],[12.4,18.2],[12.4,12]].map(chapelPos),.11);
          for (const side of [-1,1]) {
            const turn=[[19,9.6],[14,9.6],[14,7.85],[19,7.85]].map(([u,v])=>[u,side*v]);
            const tour=[[35.16,-.75],[20.97,-.75],[20.97,side*9.6],
              ...turn,...turn,[19,8.86*side]];
            const route=[...tour,...tour.slice(0,-1).reverse()].map(chapelPos);
            const [x,z]=route[0];
            p.set(x,surfaces.height(x,z)+walkEye(x,z),z);
            for(let j=1;j<route.length;j++) {
              const [u,v]=route[j-1],[a,b]=route[j];
              const n=Math.ceil(Math.hypot(a-u,b-v)/.08);
              for(let i=1;i<=n;i++) {
                const old=p.y;
                advance(u+(a-u)*i/n,v+(b-v)*i/n);
                if (Math.abs(old-p.y)>.114) throw Error('Chapel step '+[j,old,p.y]);
              }
              const expected=[1,3,6,10,11,12,16,19,21,22].indexOf(j);
              const h=(p.y-walkEye(a,b))/.55+12;
              if(expected>=0 && Math.abs(h-[35.1,35.1,38.9,42.2,42.2,42.2,38.9,35.1,35.1,33.836][expected])>.04)
                throw Error('Chapel landing '+[j,h]);
            }
          }
          // Both turns onto Little Bridge, including the narrow passage between
          // the red rails and the bank at the high end of the arch.
          const littleBridge=[...museumRun(1379216536).slice(-3),...museumRun(219389533).slice(1),
            ...museumRun(1379216535).slice(1,3)];
          for (const d of [-.32,0,.32]) follow(project(offset(littleBridge,d)),.11);
          // From the Staff Club lawn via both staircase links to the
          // shelter. Check both shoulders where the rail turns at the foot.
          const pondWalk=[[347.29,2147.29],[350.88,2150.89],[352.09,2150.29],[360.33,2146.78],
            [362.51,2146.67],[364.29,2145.36],[367.03,2144.57],[369.17,2144.57],[372.9,2145.16],
            [375.92,2146.27],[377.31,2146.64],[377.39,2146.01],[378.31,2136.71],[378.34,2136.3],
            [359.56,2132.33],[357.01,2127.14],[356.18,2125.75],[355.22,2122.04],
            [353.195,2119.355],[353.36,2118.25]];
          for (const [x,z] of project(pondWalk))
            if (Math.abs(walkEye(x,z)/.55-1.62)>.001) throw Error('Pond eye height '+[x,z]);
          for (const d of [-.42,-.32,0,.32,.42]) follow(project(offset(pondWalk,d)),.12);
          for (const [e,s] of [[251.19,2062.5],[252.61,2062.5],[251.19,2072.5],[252.61,2072.5],
            [347.52,2086.44],[248.02,2065.95],[353.475,2117.17]]) {
            const [x,z]=surveyToScene(e,s), feet=surfaces.height(x,z);
            if (!nearWall(x,z,feet,feet+walkEye(x,z))) throw Error('Missing stream guard '+[e,s]);
          }
          // The two footways turn differently where the creek passes
          // below Chung Chi Road. The end posts must clear both paths.
          follow(project([[306.5,2113.3],[308.9,2109.9],[311.2,2106.6],[314.6,2102.9]]),.11);
          follow(project([[314.7,2118],[317.2,2113.7],[319.8,2110.6],[323.3,2107],[325.3,2105]]),.11);

          // The diagonal landing has to clear the pavement even at
          // its north edge. A centreline-only walk misses the drop.
          const pondSteps=[...museumRun(230397276),...museumRun(230397275).slice(1)];
          for (const d of [-.42,-.32,0,.32,.42]) follow(project(offset(pondSteps,d)),.11);
          // The kerb is wider than the 1.30 m between the lower rails.
          const pondCrossing=[...pondSteps.slice(0,2),[347.5,2085.41]];
          for (const d of [-.6,.6]) follow(project(offset(pondCrossing,d)),.15);
          // Stay between the three roadside bays and the blue bin.
          follow(project([[347.7,2083.45],[348.9,2082.4],[350.74,2080.62]]),.12);
          // Separate both stair links from the intervening sloping path.
          // The final twelve exposed nosings are spaced about 30 cm apart.
          for (const [i,expected] of [[1,8],[2,44]]) {
            const [[e,s],[u,v]]=pondSteps.slice(i,i+2);
            const length=Math.hypot(u-e,v-s),nosings=[];
            let previous;
            for (let d=0;d<length;d+=.025) {
              const x=e+(u-e)*d/length,z=s+(v-s)*d/length;
              const y=surfaces.height(...surveyToScene(x,z))/.55;
              if (previous-y>.10) nosings.push(d);
              previous=y;
            }
            if (nosings.length!==expected) throw Error('Pond stair risers '+[i,nosings.length]);
            if (i===2) for (let k=nosings.length-11;k<nosings.length;k++)
              if (Math.abs(nosings[k]-nosings[k-1]-.30)>.035) throw Error('Pond stair pitch '+k);
          }

          // The fork is shared by the brick approach, both stair flights
          // and Alumni Trail. Walk the actual graph bends in both directions.
          for (const id of [1442185681,1442185674,1442185675,1379216538,1379216539,217710677,217710676])
            follow(project(museumRun(id)),.13);
          // Walk just inside both handrails, including the tight bends.
          const descent=[...museumRun(1379216538).reverse(),...museumRun(1379216539).reverse().slice(1)];
          for (const d of [-.32,.32]) {
            follow(project(offset(descent,d)),.13);
            follow(project(offset(museumRun(217710676),d)),.13);
          }
          // Exercise the turns as single walks. Testing each link from a
          // standing start misses the last post on the inside of the exit.
          const topTurn=[...museumRun(1442185675).slice(0,3).reverse(),...descent.slice(1,3)];
          const bottomTurn=[...descent.slice(-3),...museumRun(219393507).slice(-4,-1).reverse()];
          const westBranch=museumRun(445173964).slice(1,4);
          for (const turn of [topTurn,bottomTurn,
            [...museumRun(1379216538).slice(0,4).reverse(),...westBranch],
            [...museumRun(1379216539).slice(-4),...westBranch]]) {
            for (const d of [-.35,0,.35]) follow(project(offset(turn,d)),.13);
          }
          for (const point of [...descent,...museumRun(217710676)]) {
            if (Math.abs(walkEye(...surveyToScene(...point))-1.62*.55)>.001)
              throw Error('Stair eye height '+point);
          }
          follow(project(museumRun(217710457).slice(0,3)),.13);
          follow(project(museumRun(445173964).slice(0,14)),.13);
          follow(project(museumRun(219393507).slice(-3)),.13);
          follow(project([[204.45,1814],[204.45,1834],[204.45,1835.6],[200,1835.21],[194.46,1834.6]]),.13);
          follow(project([[194.46,1834.6],[194.2,1838.8],[193.91,1843.35]]),.13);
          follow(project([[152,1833],[165,1836.1],[175,1837.5],[194.2,1838.8],[208.3,1840.1]]),.13,true);
          for (const line of RED_BRIDGE_PATHS) follow(project(line),.15,true);

          // Both sides of the bridge must meet the fork above the stream.
          // Check the outer edge of the bend as well as the straight drive.
          for (const side of [-1.4,1.4]) {
            for (const line of [
              [[463.4,2696.8],[468.1,2696],[470.1,2695.6],[470.3,2692],[470.4,2683],[471.3,2679.4]],
              [[470.4,2683],[470.3,2692],[470.1,2695.6],[470.8,2700.6],[474.8,2703.1]],
            ]) follow(project(offset(line,side)),.08,true);
          }
          // The shoulders alongside both parapets are wider than the road.
          for (const line of [
            [[471.3,2679.4],[466.9,2680.9],[466.8,2683.4],[464.6,2690.8],[463.5,2692.2],[468.1,2696]],
            [[471.3,2679.4],[474.8,2680.9],[474.3,2683.4],[473.7,2688],[475.6,2693.2],[477.1,2695.5],[470.5,2698.5]],
          ]) follow(project(line),.15);
          // Tai Po Road uses a separate walking surface between the end
          // of Hung Kiu Lane and the southern arm of the roundabout.
          follow(project([[553.9,2697.3],[561.2,2696.6],[559.2,2691.9],[550.9,2689.3],
            [549.1,2687.4],[546.8,2684.7],[541.9,2678.7],[538.8,2677],[537,2675.5],[530.1,2675]]),.08);

          // Follow both Lai Ping pavements to the first splitter. The uphill
          // footway must continue across the service entrance at the bend.
          const laiPing = RED_BRIDGE_PATHS[2].filter(([e]) => e <= 454.1);
          for (const side of [-5.75,5.75]) follow(project(offset(laiPing,side)),.15);
          follow(project([[304.3,2698.2],[297,2692]]),.15,true);

          // Stay below the podium through the east portal. Take the
          // service aisle to each of the three spaces on the B2 plan.
          const aisle = [[304.3,2698.2],[297,2691],[291,2683],[286.2,2678]];
          for (const spur of [
            [[296.91,2680.15]],
            [[288.6,2670.7],[296.75,2669.42]],
            [[288.6,2670.7],[290.3,2662.2],[285.24,2653.65]],
          ]) {
            follow(project([...aisle,...spur]),.15);
            const [x,z] = surveyToScene(...spur.at(-1));
            const floor = surfaces.height(x,z,Infinity,'terrace');
            if (Math.abs(floor-((62.18-31.5)*.55+7.85)) > .01 || surfaces.height(x,z) > floor+.02)
              throw Error('Missing B2 service paving at '+spur.at(-1));
          }

          if (!solidWall(277.5,2652,.22)) throw Error('Open back of B2 loading court');

          // Cross the street frontage, turn under the parking canopy and
          // follow the driveways to the No. 3 gate and lower turning court.
          for (const line of [
            [[434.8,2702.1],[434.8,2713.4]],
            [[438.1,2713],[438,2709.5],[432,2710.6],[426,2713],[414,2718.2],[408.3,2720.4]],
            [[414,2718.2],[414.9,2715]],
            [[491.4,2708.3],[499,2717],[502.2,2721.3],[508,2722],[508.3,2715.5],[498,2709.4],[492.7,2708.4]],
          ]) follow(project(line),.15);
          // The gate has a sloping sill. Check both jambs and the centre.
          for (const s of [2729.45,2731,2732.65]) follow(project([[438.65,s],[442.8,s]]),.08);
          // The gate, canopy posts and bridge parapets must stop a walker.
          for (const [e,s] of [[443.36,2731],[413.28,2711.49],[464.35,2687.1],[475.3,2685.7]]) {
            if (!solidWall(e,s,.22)) throw Error('Missing Hung Kiu barrier at '+[e,s]);
          }
          for (const [x,z] of project([[466.8,2683.4],[474.3,2683.4],[434.8,2706],
            [408.3,2720.4],[414.9,2715],[442.8,2731],[508,2722]])) {
            const y = surfaces.height(x,z,Infinity,'terrace');
            if (!(y > surfaces.terrain(x,z))) throw Error('Missing Hung Kiu paving at '+[x,z]);
          }
          // The solar canopy beams are only 2.13 survey metres above the
          // stalls. An unscaled eye would appear on top of the panels.
          if (walkEye(...surveyToScene(414.9,2715)) >= 2.13*.55)
            throw Error('Eye above Hung Kiu parking canopy');

          // Cross the old west boundary in both directions. The highway,
          // village streets and original campus have separate terrain grids.
          for (const link of [
            [[-494.4,1730.5],[-487.7,1729.9],[-478.5,1730.2],[-471.4,1731],
              [-465.9,1732.1],[-453.1,1735.6],[-441.9,1740.4],[-434,1744.9],
              [-427.3,1749.1],[-419.6,1754.6],[-414,1759],[-390,1778]],
            [[-433,1735.4],[-426.6,1739],[-417.4,1745.9],[-409.7,1752.6],[-400.8,1761.7]],
            [[-446.6,1218.4],[-430.4,1215.2],[-412.9,1211.1],[-396.2,1204.3]],
            [[-434,2123.7],[-410.5,2137.4],[-401,2143]],
            [[-435.9,1056.8],[-425.6,1062.5],[-417.2,1064.7]],
            [[-435,888.5],[-423.2,881.5],[-412,874.9]],
          ]) follow(project(link),.15);

          // Yau King Lane changes both surface index and walking bounds
          // at the campus edge. Exercise normal input on both pavements,
          // not only the centreline or an isolated height query.
          const {harbourFloor}=await import('./tolo-harbour.js');
          const {default:{approaches}}=await import('./data/tolo-harbour.json',{with:{type:'json'}});
          const bend=[...approaches[0].slice(0,-1),[-420.8,782.4],[-393.3,809.4],[-364.8,835.2]];
          const normals=offset(bend,1);
          for (const side of [-1,0,1]) {
            const path=bend.map(([e,s],i)=>{
              const d=side*(5+1.4*Math.min(1,(s-614.8)/24));
              return surveyToScene(e+d*(normals[i][0]-e),s+d*(normals[i][1]-s));
            });
            for (const route of [path.slice(1),path.slice(1).reverse()]) {
              const [x,z]=route[0];
              const h=harbourFloor(...sceneToSurvey(x,z));
              p.set(x,(h==null ? surfaces.height(x,z) : h*.55)+walkEye(x,z),z);
              for (let j=1;j<route.length;j++) {
                const [a,b]=route[j-1],[c,d]=route[j], n=Math.ceil(Math.hypot(c-a,d-b)/.12);
                for (let i=1;i<=n;i++) {
                  const u=a+(c-a)*i/n, v=b+(d-b)*i/n, y=p.y;
                  state.yaw=Math.atan2(u-p.x,v-p.z);
                  stepWalk(Math.hypot(u-p.x,v-p.z)/3.4);
                  if (Math.hypot(u-p.x,v-p.z)>.001 || Math.abs(y-p.y)>.09 ||
                    p.y-walkEye(u,v)<surfaces.terrain(u,v)-.001)
                    throw Error('Yau King Lane step '+[side,...sceneToSurvey(u,v),y,p.y]);
                  samples++;
                }
              }
            }
          }
          for (const [e,s,kind] of [[-420.09,793.76,'campus-sidewalks'],[-423.6,785.9,'campus-roads']]) {
            const [x,z]=surveyToScene(e,s);
            if (!(surfaces.height(x,z,Infinity,kind)>surfaces.terrain(x,z)))
              throw Error('Buried Yau King Lane '+kind);
          }

          // The two slopes overlap at the inside of the Lai Ping Road
          // bend. Check full width, including the high side of the kerb.
          for (const [x,z] of project([[-431.13,2181.4],[-432.5,2190],
            [-431.4,2200],[-430,2211.15]])) {
            const y=Math.max(...['campus-sidewalks','campus-roads'].map(k=>surfaces.height(x,z,Infinity,k)));
            if (!Number.isFinite(y) || y<surfaces.terrain(x,z)) throw Error('Buried Lai Ping bend at '+[x,z]);
          }

          // Descend from the Tai Po Road crown and keep walking past
          // the end of the asphalt onto the Chek Nai Ping turning yard.
          follow(project([[-400.8,1761.7],[-392.8,1747.3],[-390.4,1736.4],
            [-385.4,1722.8],[-381.5,1708],[-373.8,1698.2],[-361.9,1688.7],
            [-358.5,1686.5],[-349,1681],[-341,1675],[-334.4,1670]]),.15);
          // Check that both aprons are rendered walkable surfaces.
          // A terrain-only fallback used to leave a drop at the lane cap.
          for (const [x,z] of project([[-358.5,1686.5],[-349,1681],[-510,1187],[-495,1195]])) {
            const y=surfaces.height(x,z,Infinity,'path');
            if (!Number.isFinite(y) || y<surfaces.terrain(x,z)) throw Error('Missing yard at '+[x,z]);
          }

          // The village road joins Tai Po Road at a shallow angle.
          // Its kerb must not continue into the highway running lane.
          for (const [x,z] of project([[-397.25,1775.85],[-399.72,1772.01],[-403.48,1765.34],
            [-410.22,1760.11],[-413.98,1757.12],[-420.74,1750.57]])) {
            if (['campus-sidewalks','campus-curbs'].some(k => Number.isFinite(surfaces.height(x,z,Infinity,k))))
              throw Error('Kerb in Tai Po Road at '+[x,z]);
          }
          // The footway on each side meets the marked carriageway.
          follow([3491,3495,3483].map(i => surveyToScene(...nodes[i])),.24);
          follow([[-15,-5],[-3.7,-5]],.06);
          follow([[-9.4,-14],[-11.38,-6],[-11,6]],.08,true);
          follow([[-9.4,-14],[-6.5,-6],[-2,2.5]],.08,true);
          // Walk the planner's actual route continuously from the Exit B
          // preset, then reverse it. A roof must not replace the floor.
          const {createBuildingPlanner} = await import('./building-planner.js');
          const {default: routes} = await import('./data/cuhk-routes.json', {with:{type:'json'}});
          const trips = createBuildingPlanner(routes)('place-station-b','place-136');
          const lower = trips.find(t => !t.buses).legs[0];
          if (lower.toAccess !== 'place-136-station') throw Error('Unexpected hotel arrival');
          follow([[-14.6,-5],...lower.points.map(pt => surveyToScene(...pt))],.25);
          for (const route of [[4350,4358,4359,4357],[4335,4356,4355,4354,4353,4351,4352,4339,4357,4360]]) {
            follow(route.map(i => surveyToScene(...nodes[i])),.11);
          }
          startOutsideBuilding(walkingStart('place-136','place-136-station'));
          if (Math.hypot(p.x-20.55,p.z-67.8)>.1 || Math.abs(p.y+stationDrop(p.x,p.z)-1.842)>.04)
            throw Error('Wrong start under the hotel canopy '+p.toArray());
          for (const [x,z] of [[17.83,65.91],[23.32,66.03],[20.55,68.94]]) {
            const drop=stationDrop(x,z);
            if (!nearWall(x,z,.222-drop,1.842-drop)) throw Error('Missing pier or glass at '+[x,z]);
          }
          // The Hyatt drive rises above the lower approach. Check the
          // paving through the bend and both ways down to the garden.
          follow([2732,2733,2734,2735,2736,2737,2738,2739,2740,2741,2742,2743,
                  2744,2745,2746,2747,2748,2749,955,956,957,958,959,893]
            .map(i => surveyToScene(...nodes[i])),.13,true);
          const garden = [[47,117.8],[40.8,119.45],[32.7,119.7],[28.95,119.72],[24.3,120.52],[24.3,125.85]];
          follow([...garden,[40.7,125.85],[40.7,129.15],[24.9,129.15],[24.9,133.93],
                  [30.55,133.93],[30.55,130.94],[46.5,130.94]],.13);
          follow([...garden,[16.95,125.85],[16.95,133.95],[24.9,133.95],[24.9,130.1]],.13);
          follow([[28.94,119.75],[23.6,120.4],[11.8,111.45]],.13);
          follow([[707,2489],[721.8,2492.3],[739,2498],[738.4,2523.5],
                  [736.2,2527],[731.2,2528.7],[719.8,2527.4],[700,2520.5]]
                 .map(point => surveyToScene(...point)),.09,true);
          // Carry one held forward input through the Tai Po Road switchback,
          // over East Rail and onto the Sha Tin approach. The eye height and
          // the source of walkable triangles both change near the boundary.
          const { SOUTH_CYCLE } = await import('./southern-cycle.js');
          const crossing = [[655.75,2883.5,18.57],[669.4,2883.5,16.53],[669.4,2893.4,14.49],
            [671.35,2893.4,14.49],[671.35,2882.12,12.75],[700,2881.54,12.75],
            [701.4,2881.1,12.75],[724.6,2881.1,3.53]];
          const landing = SOUTH_CYCLE.findIndex(([,s]) => s === 2881.1);
          if (landing < 1) throw Error('Missing East Rail landing');
          const south = [...crossing, ...SOUTH_CYCLE.slice(landing+1),
            [668.1,3046,15.55],[658.4,3064.9,17.1],[655.6,3069.3,17.49]];
          const north = SOUTH_CYCLE.slice(0,landing+1);
          for (const path of [north, south, south.slice().reverse(), north.slice().reverse()]) {
            const [x,z] = surveyToScene(...path[0]);
            p.set(x,path[0][2]*.55-stationDrop(x,z)+walkEye(x,z),z);
            for (let j=1; j<path.length; j++) {
              const [e,s,h]=path[j-1], [u,v,k]=path[j];
              const onSpan=crossing.includes(path[j-1]) && crossing.includes(path[j]);
              const n=Math.ceil(Math.hypot(u-e,v-s)*.55/.09);
              for (let i=1; i<=n; i++) {
                const t=i/n, E=e+(u-e)*t, S=s+(v-s)*t, [X,Z]=surveyToScene(E,S);
                const dx=X-p.x, dz=Z-p.z;
                const previous=p.y-walkEye(p.x,p.z);
                state.yaw=Math.atan2(dx,dz);
                stepWalk(Math.hypot(dx,dz)/3.4);
                protectCamera();
                const feet=p.y-walkEye(p.x,p.z);
                const level=onSpan ? surfaces.height(X,Z,Infinity,'bridge') : (h+(k-h)*t)*.55-stationDrop(X,Z);
                if (!(Math.hypot(X-p.x,Z-p.z)<.001 && Math.abs(feet-previous)<.15 && Math.abs(feet-level)<.08))
                  throw Error('East Rail stairs or cycle path blocked at '+[E,S,level,feet]);
                samples++;
              }
            }
          }
          // Enter from Station Road and continue through the hatched
          // apron to the service drive. Test both directions at eye level.
          follow([nodes[2245], nodes[2902], nodes[2898], [652.7,2188.6], [645.8,2197.7]]
                 .map(point => surveyToScene(...point)),.10,true);
          follow([2898,2899,2900,2901,2898].map(i => surveyToScene(...nodes[i])),.10,true);
          // Enter each parking court from its actual approach. Stay on
          // the deck through the bend, turn around and walk back out.
          for (const drive of [
            [[57.2,1570], [57.2,1561], [58.4,1558.2], [61,1556.8], [95,1556.6], [135,1555.1]],
            [[800,1652], [801.4,1655.1], [803.9,1656.7], [808,1657], [816,1657]],
            [[1034.4,1481.6], [1039.2,1465.2], [1041.1,1459.8], [1043.2,1456.9]],
          ]) follow(drive.map(point => surveyToScene(...point)),.10,true);
          // Follow the covered courts through the bends, both ways.
          for (const drive of [
            [[360.3,1167.9],[379,1161.4],[382.8,1161.7],[384.4,1164],[389,1177.8],[389.2,1179.6],[386.5,1182.1],[367.6,1190.4]],
            [[259,1205.8],[265.6,1209.4],[269,1207.5],[281.6,1200.9]],
            [[295,1205.6],[299.5,1203.4],[317.6,1234.5]],
            [[264.4,1260.7],[269,1270.2],[272.7,1275],[274.4,1276.9],[276.6,1277.5],[278.6,1276.7],[294.5,1267.9]],
            [[239,1310.7],[254,1302],[257.2,1302.6],[259.7,1306.5],[262.4,1312],[262.2,1314.7],[259,1317],[237.3,1329]],
          ]) follow(drive.map(point => surveyToScene(...point)),.10,true);
          // The Biotechnology drive runs between two rows of bays.
          follow([624,4087,625,626,627,628].map(i => surveyToScene(...nodes[i])),.10,true);
          for (const route of [
            [4200,4048,3042,3043,3044,3045,3046,2967,2968,2969,2033,2970,2971,2972,2973,2974,2975],
            [4322,access['place-77']], [1284,1285], [2483,2484], [1424,1425,3006,3007],
          ]) follow(route.map(i => surveyToScene(...nodes[i])),.25);

          // Leave at least two metres from the path centre to the apron.
          const {haddonDistance} = await import('./landmarks/lower-campus.js');
          for (const [a,b] of [[4094,4095],[4095,2758]]) {
            const [x,z] = nodes[a], [u,v] = nodes[b];
            for (let i=0; i<=32; i++) {
              if (haddonDistance(x+(u-x)*i/32, z+(v-z)*i/32)<2)
                throw Error('Track obstructs Nissen Huts path');
            }
          }
          const levelAt = (e,s) => surfaces.height(...surveyToScene(e,s));
          const summit = surfaces.terrain(...surveyToScene(216,1554));
          for (const [east,south] of [[181.6,1553.4],[216,1590]]) {
            const rise = (summit - levelAt(east,south)) / .55;
            if (rise < 10 || rise > 20) throw Error('Receiving station relief ' + rise);
          }
          // The Daisy Li turn shares the foot of an angled stair. Check
          // both edges of the junction and the flights off New Asia Circle.
          for (const way of [[1596,4064,4286],[1845,1846],
                             [4062,4265],[773,1437,1436,access['place-Pavilion of Harmony']]]) {
            follow(way.map(i => surveyToScene(...nodes[i])),.12);
          }
          follow([4437,4450,4451,4452,4453,4454,4455,4456,4457,4458]
                 .map(i => surveyToScene(...nodes[i])),.12,false,true);
          // New Asia Circle pavement, lower doors, west stair and Lodge bridge.
          for (const way of [
            [4393,4468,4469,4470,4471,4472,4482,4483,4485,4486,4488,4489,4490,4491,4492,4493,4494,4495,4061,4496,4232],
            [4472,4473,4474,4475,4476,4477,4478,4479,4480,4481,1625],
            [4483,4484],[4486,4487],
          ]) follow(way.map(i => surveyToScene(...nodes[i])),.12);
          follow([nodes[4490],[389.35,1493.53]].map(pt=>surveyToScene(...pt)),.12);
          // The Humanities switchback has three overlapping west landings.
          // Carry the previous height through each turn, including the descent.
          const flights = [[406.25,1484.45,137.9],[406.25,1487.08,137.9],
            [411.38,1487.08,139.6],[411.38,1485.97,139.6],[406.25,1485.97,141.76],
            [406.25,1487.08,141.76],[411.38,1487.08,143.83],[411.38,1485.97,143.83],
            [406.25,1485.97,145.99],[406.25,1487.08,145.99]];
          for (const route of [flights,flights.slice().reverse()]) {
            const [x,z] = surveyToScene(...route[0]);
            p.set(x,(route[0][2]-12)*.55+walkEye(x,z),z);
            let count = 0;
            for (let i=1; i<route.length; i++) {
              const [u,v] = surveyToScene(...route[i-1]), [r,t] = surveyToScene(...route[i]);
              const n = Math.ceil(Math.hypot(r-u,t-v)/.05);
              for (let j=1; j<=n; j++) {
                const h = p.y;
                advance(u+(r-u)*j/n,v+(t-v)*j/n);
                if (Math.abs(p.y-h)>.12) throw Error('Humanities landing jump '+[i,h,p.y]);
                if (Math.abs(p.y-h)>.044) count++;
              }
              const height = (p.y-walkEye(p.x,p.z))/.55+12;
              if (Math.abs(height-route[i][2])>.09) throw Error('Humanities landing '+[i,height]);
            }
            if (count!==48) throw Error('Humanities risers '+count);
          }
          // Carry the actual eye position through both directions at
          // every landing, including turns between different survey ways.
          for (const way of [
            [636,843,844,860], // Central Lake to The Square
            [4094,4095,2758], [4094,4208], [4095,4190], // Nissen Huts
            [2475,2476,2474,4164,2377], // Lee Woo Sing court
            [2125,2126,1015], [1623,1624], // Shaw and upper residences
            [714,713,168], [713,1505,1506], // United College stairs
            [1187,1599,1598,1597,4064,4286], // Daisy Li
            [776,1438,1439,4390,4285], [1438,4387,4386,4365,4366], [1438,4388,4389,4390], // Chih Hsing footbridges
            [774,4368,4367,4365], [1437,4369,4367],
            [1437,...Array.from({ length:17 }, (_,i) => 4369+i)], // Grace Tien stairs
            [3830,3831,3832,3833,3834,3835,1163,1162], // I-House
            [2954,61,2955,3253], [2957,2956,4044,4272], // Pond Crescent
            [1135,1433,1969,1968], [449,3837,3838,3839,1968], // Clinic Road
            [133,3212,3213,3214,1466], [137,3215,3216,3217,1461],
            [3224,3225,1168], [3230,3227,3296,4217], [3231,3297,3228],
            [151,156], [3201,3437,3438,300,10], [3489,2049,3490],
            [2550,2560,2561,2545], [3223,3309,1612],
            // Sweetheart Path, the station overlook and the laboratory stair.
            [470,754,753,752,751,4100,750,749,748,747,746,708], [4100,4184],
            [2713,2714], [1200,539], // Hillside kerbs
            [1626,1648,4067,4288], [4067,4068,2705], [2688,2710], [2689,2709], // T.C. Cheng and Adam Schall
            [4073,4292,4293], [4104,4299], [4097,4276], // Kuo Mou, Morningside, East Wing
            [775,access['place-New Asia College Clock Tower']],
            // New Asia Circle to Ch'ien Mu Library, its side ramp,
            // Humanities, Cheng Ming and both amphitheatre aisles.
            [1221,4391,4392,4393,4394,4395,4396,4397,1625,4060,4405,4283,4284],
            [4405,4406,4407,4408,4284], [4060,4409,4410,4411,4282],
            [4060,4412,4413,4411], [711,4398,4399,4400,4401,4402,1625],
            [4402,1600,4060], [4059,4403,4404,4281], [4399,4403,4423,4414],
            [4364,4363,4414,4415,4416,4417,1601,1600],
            [4364,4418,4419,4420,4421,4422,3261,3262,3263,3264,3265,3266,4424,3267],
            [1601,1602,1603,1604,1605,1606,3259,3260,3261], // Staff Student Centre, both levels of the bridge
            [1606,1607,1608,4425,4426,4427,4428,4429,4430,4431,4432,4433,4434],
            [770,4436,4437,4438,4439,4440,4441,4442,4443,4444,4430,4431,4432,4433,4434],
            [4441,4447,4448,4449,4427,4435,4433,4434], [4442,4445,4446,4361,775],
            [712,4362,4363,access['place-New Asia Amphitheatre']],
            [1799,1800,1805], [2754,2780], // Station D and Hyatt
            [2482,4002,4003], hillRoute, // Chung Chi, Hui Yeung Shing stair
            [1359,4216], [4331,4241], [4332,4333], [4331,4332], [4110,4308,4309,4310],
            // Both sides of the ramp landing join at 4573, above Pond Crescent.
            [2923,2924,2925,4573,4570,4574,2926,2927],
            [4573,4571,4572,2597,2596,2595,2594,2593,2592],
            [2592,4569,4568,3758,4567,4566,3757,3756,3755,1356,1355,4053,4279],
            [1357,1345,1346,1347,1348,4575,4576,1349,1350,1351,1352,1353],
            [1353,1354,4053,4279], [2933,4277],
            // Yasumoto west bridge, plaza and both flights to Wu Ho Man Yuen.
            [3736,3754,3722,3723,3724,1415,1416,3727,3728,1306,3729,3730,1303,3731,3732,3725,3726,3733,3734,3735],
            [3090,1426,1427,3719,3084,1414,1415], [1427,1420,1421,3719,3084,3720,3721,1414],
            [1416,1298,1297,1302,1301,1307,1304,1308,1432,3095,3094,3093,1300],
            [3091,3092], [1281,3753,3752],
            // Library façades, the chapel plinth and concert hall stair junction.
            [2704,2703,4066,2698,2697], [824,825,826,4125], [1459,3310,3311], [3298,3299,3300],
            [3693,3692,3691,3690,1071], [3690,3805], [3998,3999],
            [3048,3049,3050,3051,4006], [3055,3051,3083], [4041,3816,3817,3818,2949],
            [1315,1316,1317,1318,1319,1320,1321,1322,1323], [2759,2760,4090,4091,2761,4166],
            [3716,3715,4159,3714,3713], [3714,3717], [3712,3711],
            // Station frontage, crossing, bus bays and the Science Park waterfront.
            [1289,1288,1287,1982,2421,2422,2423,2424,2425,2426],
            [2421,2422,2423,2424,2425,2426,2427,2428,2429,2430,2431,2432,2433,2434,2435,2436,2437,4093,4324,4325],
            [2851,3656,3657,3658,973,945,951,940,3661,3662,2437],
            [973,972,971,2853,964], [945,944,2854,873], [951,950,949,1877],
            [2493,2494,2495,2496,2424], [2495,2821], [1288,2497],
            [2817,961,960,2852], [946,947], [3658,3659], [951,940,3661,3662], [941,940,939,938],
            [1892,3887,3886,3662], [874,4329,4093,4324], [938,4330,2450],
            [828,827,3543,2485,2486], [3556,3557,3558,3559], [3769,3770,3771,3772,3126],
            [3607,3608,3609,3610], [3922,3923,3924,3120], [3956,3957,3958,3959],
            // Stop outside projecting windows, fins and canopies at these thresholds.
            ...links.filter(link => [
              'place-174','place-162','place-mona-passage','place-100',
              'place-91','place-37-east','place-4','place-3-south','place-31',
              'place-38','place-30','place-80','place-70','place-50-west',
            ].includes(link.id)).map(link => link.nodes),
            // CYT forecourt, public hotel approach and both Ho Tim doors.
            [2436,2437,3662,3661,940,939,938,4330,1877,1876,1875,1874,2438,3363],
            [874,4334,4335,4336,4337,2788,4338,4339],
            [4336,4340,4341,4342,4343,4344,4345,2796,2797,2798,2799,2800,2801,2802,2781,2803,2804,2805,2806,2807,2808,2809],
            [2804,2780], [4044,4272], [2482,4001],
            [795,796,797,2534,2533,2532],
            [1539,2054,2053,4004], [2052,2053], // Hang Seng Hall covered path
            [1809,1810], [1205,1204,4056,4212], [3255,4104],
            [3207,3208,3485,3486,3487,3488],
            // Both branches of the stairs beside the Chak Cheung flyover.
            [2162,2163,2164,2165,2166,2167,2168,2169,2170,2171,2172,2173,2174,1745,1746,1749,1747],
            [2174,2175,2176,2177,2178,2179,2180,3237,1749], [2180,2181,2182],
          ]) follow(way.map(i => surveyToScene(...nodes[i])),.35);
          // The Lady Shaw road clearance must leave the north landing
          // flush with the last University Mall tread.
          const mallEnd=surfaces.height(...surveyToScene(245.8,1753.96));
          const spanStart=surfaces.height(...surveyToScene(245.8,1754.04),Infinity,'bridge');
          const roofEnd=surfaces.height(...surveyToScene(245.7,1778.36),Infinity,'bridge');
          if (!(Math.abs(spanStart-mallEnd)<.025 && Math.abs(roofEnd-49.18)<.02))
            throw Error('Lady Shaw span levels '+[mallEnd,spanStart,roofEnd]);
          follow([59,3679,3680,3681,60,3682,3683,3684,3678]
                 .map(i => surveyToScene(...nodes[i])),.12,true);
          // Walk the centreline in both directions. The four pier
          // footprints must block a walker and stay out of the asphalt.
          follow([2076,2077,2078,3207,3208].map(i => surveyToScene(...nodes[i])),.13,true);
          const {FOUR_PILLARS} = await import('./campus-highways.js?roads=5');
          if (FOUR_PILLARS.length !== 4) throw Error('Missing entrance pier');
          for (const [e,s] of FOUR_PILLARS) {
            const [x,z] = surveyToScene(e,s);
            if (!solidWall(e,s,.22) || Number.isFinite(surfaces.height(x,z,Infinity,'campus-roads')))
              throw Error('Entrance pier collision or road alignment at '+[e,s]);
          }
          const leeLoop = Array.from({length:28}, (_,i) => 2635+i);
          follow([...leeLoop,leeLoop[0]].map(i => surveyToScene(...nodes[i])),.12,true);

          // Walk uphill and downhill through the mouths, using the same
          // movement and collision tests as keyboard and joystick input.
          for (const [a,b] of [
            [[-26.3,1705.1],[-30,1696]],  // Library Boulevard
            [[308.1,1856],[309.2,1846.5]],  // Chung Chi Road
            [[446,1816],[439,1809]],  // Clinic Road
            [[192,1593],[196,1600]],  // United Road
            [[235,1193],[229,1185]],  // Residence Road
            [[354,2239.7],[344,2243.9]],  // Ho Tim link
            [[794,1944.7],[805,1943.5]],  // University Avenue roundabout
          ]) {
            for (const [from,to] of [[a,b],[b,a]]) {
              const [u,v]=surveyToScene(...from), [r,s]=surveyToScene(...to);
              const startY=surfaces.height(u,v,Infinity,'campus-roads');
              p.set(u,startY+walkEye(u,v),v);
              const n=Math.ceil(Math.hypot(r-u,s-v)/.12);
              for (let i=1;i<=n;i++) {
                const x=u+(r-u)*i/n, z=v+(s-v)*i/n;
                const y=p.y;
                advance(x,z);
                const road=surfaces.height(x,z,Infinity,'campus-roads');
                if (!Number.isFinite(road) || Math.abs(p.y-y)>.12 || Math.abs(p.y-road-walkEye(x,z))>.13)
                  throw Error('Uneven junction at '+[from,to,i,p.y,y,road]);
              }
            }
          }

          // Follow full turns in Ground view, including split arcs at Shaw,
          // the hillside approach to Hall 1 and the hotel service road.
          for (const [e,s,r] of [[-295.7,1383,9.1], [915.8,1368.3,8.45],
                                 [800.1,1642.6,9.5],
                                 [90.25,1039.1,10.5], [723.31,2660.93,8.9]]) {
            const [cx,cz] = surveyToScene(e,s);
            const bed = surfaces.height(cx,cz,Infinity,'campus-road-islands');
            for (let i=0; i<=320; i++) {
              const a = i*Math.PI/160;
              const [x,z] = surveyToScene(e+r*Math.cos(a),s+r*Math.sin(a));
              const road = surfaces.height(x,z,Infinity,'campus-roads');
              const rise = bed+stationDrop(cx,cz)-road-stationDrop(x,z);
              if (!(Math.abs(rise-.1)<.01)) throw Error('Missing turn or island at '+[e,s,i]);
              if (!i) p.set(x,road+1.62,z);
              else advance(x,z);
              if (Math.abs(p.y-road-walkEye(x,z))>.13) throw Error('Step on turn at '+[e,s,i,p.y,road]);
            }
          }

          // Each leg uses the previous step's actual pose, including on turns.
          const ids = [191770423,217711451,217711476,217711478,696387725,230131246,
                       1424900705,230238514,219389533,923320397,948693808,170336286];
          // A walkable centreline can still run straight into a visible
          // retaining wall. Check the actual faces on both ferry paths.
          const {Raycaster,Vector3} = await import('three');
          const ray = new Raycaster();
          // Check the two slip roads beside the Hyatt and the clear
          // space above both Tolo carriageways below the joined span.
          for (const [x,z,h] of [[78.3,60,14.3],[75.6,90,15.6],[67.5,135,13.7],
                [80.4,90,15.44],[85.5,90,14.72],[85.2,124,16.3],[94,140,16.9]]) {
            ray.set(new Vector3(x,16,z),new Vector3(0,-1,0));
            const decks=ray.intersectObject(highwayFaces[1],false);
            const expected=.155+(h-7.13)*.55-stationDrop(x,z);
            if (!decks.length || Math.abs(decks[0].point.y-expected)>.15)
              throw Error('Ma Liu Shui slip road grade at '+[x,z]);
            if (z===124 || z===140) {
              const bottom=ray.intersectObject(highwayFaces[0],false)[0];
              if (!bottom || bottom.point.y-decks.at(-1).point.y<2.85)
                throw Error('Missing clearance above Tolo Highway at '+[x,z]);
            }
          }
          for (const x of [94.15,104.43]) for (const offset of [-3.45,0,3.45]) {
            // Trace the grade under the slip road. A horizontal ray
            // would leave the carriageway as the station offset tapers.
            const point = (d,y) => {
              const u=x+offset-.1925*d, v=80+d;
              return new Vector3(u,y-stationDrop(u,v),v);
            };
            for (const y of [.34,1.4,2.85]) {
              for (let d=0;d<88;d+=2) {
                const start=point(d,y), direction=point(d+2,y).sub(start);
                ray.far=direction.length();
                ray.set(start,direction.normalize());
                if (ray.intersectObject(highwayFaces[0],false).length)
                  throw Error('Obstruction on Tolo Highway at '+[x,offset,y,d]);
              }
            }
          }
          ray.far=Infinity;
          for (const id of [255891650,558847076]) {
            ids.push(id);
            const path = links.find(link => link.id === id).nodes;
            let under = false;
            for (let i=1; i<path.length; i++) {
              const [x,z] = surveyToScene(...nodes[path[i-1]]);
              const [u,v] = surveyToScene(...nodes[path[i]]);
              const direction = new Vector3(u-x,stationDrop(x,z)-stationDrop(u,v),v-z);
              const eye = new Vector3(x,pathHeight(x,z,nodes[path[i-1]],nodes[path[i]])+1.62,z);
              ray.far = direction.length();
              ray.set(eye,direction.normalize());
              if (ray.intersectObjects(highwayFaces,false).length) throw Error('Sealed subway '+id);
              ray.far = 5;
              // The stairs start higher than the floor beneath the ramp.
              const mx=(x+u)/2, mz=(z+v)/2;
              eye.set(mx,pathHeight(mx,mz,nodes[path[i-1]],nodes[path[i]])+1.62,mz);
              ray.set(eye,new Vector3(0,1,0));
              const ceiling = ray.intersectObjects(highwayFaces,false)[0];
              if (ceiling && ceiling.distance < .3) throw Error('Low subway '+id);
              under ||= !!ceiling;
            }
            if (!under) throw Error('Missing overhead ramp '+id);
          }
          for (const id of ids) {
            const way = links.find(l => l.id === id).nodes.slice();
            if (id === 948693808) {way.unshift(798); way.push(1985);}
            if (id === 170336286) {way.unshift(2030); way.push(812);}
            for (const order of [way,way.slice().reverse()]) {
              const [x,z] = surveyToScene(...nodes[order[0]]);
              p.set(x,pathHeight(x,z,nodes[order[0]],nodes[order[1]])+walkEye(x,z),z);
              for (let j=1; j<order.length; j++) {
                const a=nodes[order[j-1]], b=nodes[order[j]];
                const [u,v]=surveyToScene(...a), [r,s]=surveyToScene(...b);
                const n=Math.ceil(Math.hypot(r-u,s-v)/.16);
                for (let k=1; k<=n; k++) {
                  const x=u+(r-u)*k/n, z=v+(s-v)*k/n;
                  advance(x,z);
                  // At the Lee Woo Sing turn the landing covers the top two
                  // treads. Stay on the higher of those two visible surfaces.
                  const expected = pathHeight(x,z,a,b);
                  const floor = surfaces.height(x,z,expected+.42);
                  const feet=p.y-walkEye(x,z);
                  if (feet < expected-.02 || Math.abs(feet-floor) > .02)
                    throw Error('Lost deck ' + [id,x,z,p.y]);
                }
              }
            }
          }
          // Walk the length of Engineering Bridge to the building facade.
          // Then cross beneath the spans on the road, in both directions.
          for (const sign of [1,-1]) {
            const x=-189.57;
            let z=sign>0 ? -330.5 : -307;
            p.set(x,surfaces.height(x,z,Infinity,'bridge')+walkEye(x,z),z);
            for (let i=0;i<150;i++) {
              z += sign*.155;
              advance(x,z);
              if (Math.abs(p.y-surfaces.height(x,z,Infinity,'bridge')-walkEye(x,z))>.01)
                throw Error('Lost engineering deck');
            }
            for (const node of [[291.4,1848],[291.4,1866],[409.67,1958.51]]) {
              const [cx,cz]=surveyToScene(...node), x0=cx-sign*1.5;
              p.set(x0,surfaces.height(x0,cz,Infinity,'campus-roads')+walkEye(x0,cz),cz);
              for(let i=1;i<=20;i++){
                const x=x0+sign*.15*i;
                advance(x,cz);
                if (p.y-walkEye(x,cz)>surfaces.height(x,cz,Infinity,'campus-roads')+.33)
                  throw Error('Jumped from road to deck at ' + node);
              }
            }
          }
          // Traverse both ways, including the bends inside the buildings.
          // Both bridges connect to the same 5/F corridor at Ho Sin-Hang.
          // The uphill wall can clip the floor even when the centre is clear.
          const [ax,az]=surveyToScene(...nodes[3252]), [bx,bz]=surveyToScene(...nodes[3082]);
          const length=Math.hypot(bx-ax,bz-az);
          for (let i=1;i<100;i++) for (const offset of [-.79,0,.79]) {
            const x=ax+(bx-ax)*i/100+offset*(bz-az)/length;
            const z=az+(bz-az)*i/100-offset*(bx-ax)/length;
            if (!(surfaces.height(x,z,Infinity,'passage') > surfaces.terrain(x,z)+.025))
              throw Error('Chung Chi Administration hillside through floor');
          }
          const spans = [
            ['Mong Man Wai upper',[4254,4033,4326,3880],67.2925],
            ['Mong Man Wai ground',[4532,3881,3880],45.2925],
            ['Engineering', [758,759,1061,1062,3970,760,761,3882,3883], 41.58],
            ['Mong north', [1247,756,755,3884,3883], 33.24],
            ...[-.15,.15].map(d=>['North bridge offset',
              project(offset([1247,756,755,3884,3883].map(i=>nodes[i]),d)),33.24]),
            ['Mong east', [579,3883], 27.75],
            ['Lee Shau Kee', [164,1060,3885], 62.1],
            ['Lee east', [151,1471,3885], 51.3975],
            ['Lee east centre', [surveyToScene(-36.6,1710.27),surveyToScene(-44.2,1710.27),3885], 51.3975],
            ['Benjamin Franklin', [1455,3239,1446], 43.6],
            ['University Station', [surveyToScene(556.69,2373.56),3361,3362,
              surveyToScene(611,2391),surveyToScene(611,2403)], .161-PLAZA_DROP],
            ['Chung Chi Admin', [3252,3082,3058], 11],
            ['Chan', [1542,1543,1609,3879,3878,1963], 66.96],
            // Both Kunkle decks share the same plan coordinates.
            ['Lower',[4116,4211,[-138.7,-281.75],[-139.1,-278.3],[-137.95,-276.7],3356,3355,3354,[-115,-254.35]],23.45],
            ['Upper',[579,[-140.4,-292],[-139.9,-289.45],[-139.1,-286.6],[-139.1,-278.3],[-137.95,-276.7],[-120.27,-259.72],[-115,-254.35]],26.55],
            ['Street',[88,[-114.85,-243.7],[-112.67,-243.78],[-110.1,-245.36],[-111.45,-246.83],[-112.6,-248.12],[-115,-254.35]],16.65],
            ['Side',[3357,3359,3356,3355,3354],23.45],
            ['Up',[3357,4116,3358,579],27.75],
            ['Shaw', [4296,4297,[-536.5,-608.4],[-539,-621],[-546.15,-625],[-546.15,-638],[-543.55,-642]], 30.78],
            ['Shaw north', [4075,4233,[-543.55,-642]], 18.72],
          ];
          for (const [name,ids,level] of spans) {
            const path = ids.map(i => Array.isArray(i) ? i : surveyToScene(...nodes[i]));
            // Stop just short of the solid rear wall or lift doors.
            function trim(i,j) {
              const a=path.at(i), b=path.at(j);
              const t=.65/Math.hypot(b[0]-a[0],b[1]-a[1]);
              for(let k=0;k<2;k++) a[k]+=(b[k]-a[k])*t;
            }
            if(['Lower','Upper','Street','Shaw','Shaw north','Mong Man Wai upper','Mong Man Wai ground'].includes(name)) trim(-1,-2);
            for (const order of [path,path.slice().reverse()]) {
              const [x,z] = order[0];
              const indoor=surfaces.height(x,z,level+.6,'passage');
              // The Mong Man Wai stops share a shaft. Select the incoming floor.
              const start = name.startsWith('Mong Man Wai') ? level : Math.max(indoor,surfaces.height(x,z));
              p.set(x,start+walkEye(x,z),z);
              let entered=false;
              for(let j=1;j<order.length;j++) {
                const [a,b]=order[j-1], [c,d]=order[j];
                const n=Math.ceil(Math.hypot(c-a,d-b)/.11);
                for (let i=1;i<=n;i++) {
                  const u=a+(c-a)*i/n, v=b+(d-b)*i/n;
                  const previous=p.y;
                  advance(u,v);
                  const expected = surfaces.height(u,v,level+.6,'passage');
                  if (name === 'Upper' && Math.abs(u+128)<.08 && Math.abs(p.y-26.55-1.62)>.01)
                    throw Error('Fell onto lower Kunkle deck');
                  if (Number.isFinite(expected)) {
                    const feet=p.y-walkEye(u,v);
                    if(feet < expected-.02 || feet > expected+.42) throw Error(name+' lost corridor');
                    entered=true;
                  }
                  if(Math.abs(p.y-previous)>.421) throw Error(name+' discontinuity');
                }
              }
              if(!entered) throw Error(name+' missed interior');
            }
          }
          // Start each approach independently, including at the shared
          // graph point. The incoming edge must select the correct floor.
          for (const [a,b,destination] of [
            [4326,3880,'New Asia Circle · 7/F'], [3881,3880,'Central Avenue · G/F'],
            [761,3882], [755,3884], [3882,3883,'Ho Sin-Hang'], [3884,3883,'North bridge'],
            [579,3883,'East exit'], [1060,3885,'United College bridge'], [1471,3885,'East exit'],
          ]) {
            for (const [i,j] of [[a,b],[b,a]]) {
              const [x,z] = surveyToScene(...nodes[i]), [u,v] = surveyToScene(...nodes[j]);
              const floor = (x,z) => pathHeight(x,z,nodes[i],nodes[j]);
              const n = Math.ceil(Math.hypot(u-x,v-z)/.09);
              p.set(x,floor(x,z)+walkEye(x,z),z);
              for (let k=1; k<=n; k++) {
                const X=x+(u-x)*k/n, Z=z+(v-z)*k/n;
                advance(X,Z);
                if (Math.abs(p.y-walkEye(X,Z)-floor(X,Z))>.42) throw Error('Lost landing '+[i,j,k]);
              }
              if (j===b && destination && passages.locate(p,walkEye(p.x,p.z)).lift?.to !== destination)
                throw Error('Wrong lift stop '+[i,j]);
            }
          }
          // The survey mask opens only inside the actual corridors.
          for(const {b,dx,dz,half} of passages.lifts) {
            for(const side of [0,-1,1]) {
              p.set(b.x-dx,b.y+walkEye(b.x-dx,b.z-dz),b.z-dz);
              state.yaw=Math.atan2(dx,dz)+side*Math.PI/2;
              for(let j=0;j<14;j++) stepWalk(.05);
              const distance=Math.hypot(p.x-b.x+dx,p.z-b.z+dz);
              if(distance >= (side ? half : 1) || distance < .35) throw Error('Lobby wall '+distance);
            }
          }
          const doors=Object.keys(access).filter(k=>k.startsWith('place-'));
          for(const key of doors){
            startOutsideBuilding(walkingStart(key));
            const origin=p.clone();
            if(solidWall(...sceneToSurvey(p.x,p.z),.22) || nearWall(p.x,p.z,p.y-walkEye(p.x,p.z),p.y))
              throw Error('Inside wall at '+key);
            for(let i=0;i<3;i++) stepWalk(.05);
            if(Math.hypot(p.x-origin.x,p.z-origin.z)<.49 || p.y<surfaces.terrain(p.x,p.z)+walkEye(p.x,p.z)-.001)
              throw Error('No clear exit at '+key);
          }
          // The place card starts facing out onto the lower deck. A half
          // turn and a straight walk must reach the lift without repositioning.
          startOutsideBuilding(walkingStart('place-179'));
          state.yaw += Math.PI;
          for (let i=0;i<38;i++) stepWalk(.05);
          const {lift} = passages.locate(p,walkEye(p.x,p.z));
          if (lift?.lift !== 'ksc' || lift.to !== 'Lower bridge') throw Error('Kunkle start');
          // Keep a clear aisle past the CYT bench, displays and queue posts,
          // including the two far lift thresholds by the diagonal façade.
          function lobbyWall(x,z) {
            const feet=.05-stationDrop(x,z);
            return nearWall(x,z,feet,feet+1.62);
          }
          function clearHall(x,z) {
            if (lobbyWall(x,z)) throw Error('CYT lobby obstruction '+[x,z]);
          }
          for (let z=53; z<65.9; z+=.12)
            for (let x=1.36; x<4.35; x+=.12) clearHall(x,z);
          for (let z=66; z<69.17; z+=.12) clearHall(1.95,z);
          for (const center of [57.6,61.2,63.9,66.6])
            for (let x=5.8; x<8.18; x+=.08)
              for (const side of x<7.89 ? [-.54,0,.54] : [-.32,0,.32]) clearHall(x,center+side);
          for (const [x,z] of [[.99,59.5],[.99,61.45],[5.46,53.78],[5.33,53.43],
                               [-.24,49.85],[-.24,50.21],[.86,66.51],[2.93,69.06],[8.35,66.6]])
            if (!lobbyWall(x,z)) throw Error('Missing CYT collision at '+[x,z]);
          // Closed adjacent lift and both sides of the open G/F doorway.
          for (const z of [57.6, 61.2, 61.55, 60.85]) {
            p.set(7.2,1.67-stationDrop(7.2,z),z);
            state.yaw = Math.PI/2;
            for (let j=0;j<11 && state.sceneKey==='route';j++) stepWalk(.05);
            if (z<60) {
              if (state.sceneKey!=='route' || p.x>8.42) throw Error('Entered closed CYT lift');
            } else {
              if (state.sceneKey!=='corridor' || state.waypointId!=='floor9')
                throw Error('Missed open CYT lift at '+[z,p.x,p.z]);
              __explore.jumpTo('station',{instant:true});
            }
          }
          return [samples,doors.length];
        }""")
    finally:
        if mobile:
            session.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
            session.detach()
        else:
            page.keyboard.up("ArrowUp")
    assert page.evaluate("!state.stick.x && !state.stick.z && !state.keys.has('ArrowUp')")
    # Call the C lift from the ramp and the upper footbridge. The other
    # end of the trip must be clear of both the closed leaf and the call zone.
    # The lower arrival is partway down the short ramp. Both elevations
    # are in mPD, independently of the interchange's original coordinates.
    for e, s, dest, height in [(566.46,2359.79,'Platform 1',11.10),
                               (567.86,2355.51,'Station Piazza',5.80)]:
        page.evaluate("""([e,s])=>{
          const [x,z]=surveyToScene(e,s);
          cam.position.set(x,surfaces.height(x,z)+walkEye(x,z),z);
          frame();
        }""", [e,s])
        press(f'#passage-card button:text-is("Lift to {dest}")')
        assert page.evaluate("""height=>{
          frame();
          const {x,y,z}=cam.position, feet=y-walkEye(x,z);
          return Math.abs(12+feet/.55-height)<.09 && !nearWall(x,z,feet,y) &&
            Math.abs(surfaces.walk(x,z,feet)-feet)<.01 &&
            document.getElementById('passage-card').hidden;
        }""", height), dest
    # Visit every destination through actual click/touch controls.
    lifts = page.evaluate("passages.lifts.map(({lift,to})=>[lift,to])")
    assert len(lifts) == 12
    assert [dest for group, dest in lifts if group == 'mmw'] == [
        'New Asia Circle · 7/F', 'Central Avenue · G/F']
    assert [dest for group, dest in lifts if group == 'ksc'] == [
        'Lower bridge', 'Upper bridge', 'Entrance steps']
    for i, (group, name) in enumerate(lifts):
        page.evaluate("""i=>{
          const {b,dx,dz}=passages.lifts[i];
          cam.position.set(b.x-dx*1.8,b.y+walkEye(b.x-dx*1.8,b.z-dz*1.8),b.z-dz*1.8);
          frame();
        }""", i)
        if group in ('ksc', 'shaw', 'mmw'):
            assert 'lift location estimated' in page.locator('#passage-card span').inner_text()
        bounds = page.locator('#passage-card').bounding_box()
        pad = page.locator('#walk-pad').bounding_box()
        assert bounds['x'] >= pad['x'] + pad['width'] and bounds['y'] >= 0
        for j, (key, dest) in enumerate(lifts):
            if key != group or j == i:
                continue
            press(f'#passage-card button:text-is("Lift to {dest}")')
            assert page.evaluate("""j=>{
              const {b,dx,dz}=passages.lifts[j], p=cam.position;
              frame();
              return Math.hypot(p.x-b.x+dx,p.z-b.z+dz)<.01 && Math.abs(p.y-b.y-walkEye(p.x,p.z))<.35
                && Math.sin(state.yaw)*dx + Math.cos(state.yaw)*dz < -.99
                && !nearWall(p.x,p.z,p.y-walkEye(p.x,p.z),p.y);
            }""", j), (name, dest)
            press(f'#passage-card button:text-is("Lift to {name}")')
    press('[data-mode="orbit"]')
    print("Continuous ground walking passed", result[0], "steps and", result[1], "entrances")
