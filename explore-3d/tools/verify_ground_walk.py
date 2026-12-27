"""Continuous movement checks for the instrumented Chromium map in verify_shuttle_tours."""

def verify_ground_walk(page, press, mobile):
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
          const {default: {nodes, access}} = await import('./data/cuhk-walks.json', {with:{type:'json'}});
          const {default: {links}} = await import('./data/cuhk-pedestrian.json', {with:{type:'json'}});
          const p = cam.position;
          let samples = 0;
          function advance(x,z) {
            const dx = x-p.x, dz = z-p.z;
            const distance = Math.hypot(dx,dz);
            if (distance > .171) throw Error('Missed step');
            state.yaw = Math.atan2(dx,dz);
            stepWalk(distance/3.4);
            if (!(Math.hypot(x-p.x,z-p.z) < .001 && p.y >= surfaces.terrain(x,z)+1.619))
              throw Error('Blocked or below terrain at ' + [x,z,p.x,p.y,p.z]);
            samples++;
          }
          const start = p.clone();
          stepWalk(.05);
          if (start.distanceTo(p) < .16) throw Error('Station input did not move camera');
          // Approach Exit B from the interchange. The back wall lies at x = -20.4.
          p.set(-15,1.74,-8);
          state.yaw = -Math.PI/2;
          for (let i=0; i<55; i++) stepWalk(.05);
          if (!(p.x > -20.4 && p.x < -16)) throw Error('Station wall ' + p.x);

          // Each leg uses the previous step's actual pose, including on turns.
          const ids = [191770423,217711451,217711476,217711478,696387725,230131246,
                       1424900705,230238514,219389533,923320397,948693808,170336286];
          for (const id of ids) {
            const way = links.find(l => l.id === id).nodes.slice();
            if (id === 948693808) {way.unshift(798); way.push(1985);}
            if (id === 170336286) {way.unshift(2030); way.push(812);}
            for (const order of [way,way.slice().reverse()]) {
              const [x,z] = surveyToScene(...nodes[order[0]]);
              p.set(x,pathHeight(x,z,nodes[order[0]],nodes[order[1]])+1.62,z);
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
                  if (p.y < expected+1.6 || Math.abs(p.y-floor-1.62) > .02)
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
            p.set(x,surfaces.height(x,z,Infinity,'bridge')+1.62,z);
            for (let i=0;i<150;i++) {
              z += sign*.155;
              advance(x,z);
              if (Math.abs(p.y-surfaces.height(x,z,Infinity,'bridge')-1.62)>.01)
                throw Error('Lost engineering deck');
            }
            for (const node of [[291.4,1848],[291.4,1866],[409.67,1958.51]]) {
              const [cx,cz]=surveyToScene(...node), x0=cx-sign*1.5;
              p.set(x0,surfaces.height(x0,cz,Infinity,'campus-roads')+1.62,cz);
              for(let i=1;i<=20;i++){
                const x=x0+sign*.15*i;
                advance(x,cz);
                if (p.y>surfaces.height(x,cz,Infinity,'campus-roads')+1.95)
                  throw Error('Jumped from road to deck at ' + node);
              }
            }
          }
          const doors=Object.keys(access).filter(k=>k.startsWith('place-'));
          for(const key of doors){
            startOutsideBuilding(walkingStart(key));
            const origin=p.clone();
            if(solidWall(...sceneToSurvey(p.x,p.z),.22) || nearWall(p.x,p.z,p.y-1.62,p.y))
              throw Error('Inside wall at '+key);
            for(let i=0;i<3;i++) stepWalk(.05);
            if(Math.hypot(p.x-origin.x,p.z-origin.z)<.49 || p.y<surfaces.terrain(p.x,p.z)+1.619)
              throw Error('No clear exit at '+key);
          }
          return [samples,doors.length];
        }""")
    finally:
        if mobile:
            session.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
            session.detach()
        else:
            page.keyboard.up("ArrowUp")
    assert page.evaluate("!state.walkHold && !state.keys.has('ArrowUp')")
    press('[data-mode="orbit"]')
    print("Continuous ground walking passed", result[0], "steps and", result[1], "entrances")
