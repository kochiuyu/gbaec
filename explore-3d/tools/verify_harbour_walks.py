"""Check real camera movement across district boundaries, turns and split levels."""


def verify_harbour_walks(page, press, mobile):
    # Project a visible roof and a sloping open span into the actual canvas.
    # Picking the terrain plane here would leave the walker in the river.
    tap = page.touchscreen.tap if mobile else page.mouse.click
    for waypoint, e, s, roof in [('tai-po-centre-bridge', -3600.5, -1708, 14.45),
                                  ('lam-tsuen-bridge', -4084.2, -1665.27, 10.60),
                                  ('yuen-shin-road', -2827.3, -1552, None),
                                  ('twin-bridges', 952.7, 3588.25, None)]:
        page.evaluate("id=>{__explore.jumpTo(id,{instant:true});frame()}", waypoint)
        press('[data-mode="walk"]')
        u, v, level = page.evaluate("""async ([e,s,roof])=>{
          const {harbourFloor}=await import('./tolo-harbour.js');
          const [x,z]=surveyToScene(e,s), h=harbourFloor(e,s);
          const r=mapRuntime.renderer.domElement.getBoundingClientRect();
          cam.updateMatrixWorld();
          const p=cam.position.clone().set(x,(roof??h)*.55,z).project(cam);
          return [r.left+r.width*(1+p.x)/2,r.top+r.height*(1-p.y)/2,h];
        }""", [e, s, roof])
        tap(u, v)
        assert page.evaluate("""([e,s,h])=>{
          const {x,y,z}=cam.position, [u,v]=sceneToSurvey(x,z);
          return state.mode==='walk' && Math.hypot(u-e,v-s)<3 &&
                 Math.abs((y-walkEye(x,z))/.55-h)<.25;
        }""", [e, s, level]), waypoint
        press('[data-mode="orbit"]')
    print('Covered and open bridge picks passed')
    stats = page.evaluate("""async () => {
      const {districtViews,taiPoEstates} = await import('./harbour-views.js');
      const {harbourFloor,harbourStart,harbourHeight} = await import('./tolo-harbour.js');
      const {default:data} = await import('./data/tolo-harbour.json',{with:{type:'json'}});
      const {default:west} = await import('./data/tolo-districts.json',{with:{type:'json'}});
      const {default:pak} = await import('./data/pak-shek-kok.json',{with:{type:'json'}});
      const T=await import('three');
      const pose=([x,z],h)=>{
        const [u,v]=surveyToScene(x,z);
        return new T.Vector3(u,h*.55+walkEye(u,v),v);
      };
      const click=s=>document.querySelector(s).click();
      const local=taiPoEstates.filter(wp=>wp.harbour.walkName===wp.title);
      if (local.length!==21) throw Error('Missing Tai Po estate starts '+local.length);
      for (const {id,title,harbour,orbit} of [...districtViews,...local]) {
        if (harbour.walkName!==title || !harbourStart(...harbour.start))
          throw Error('Missing local preset '+id);
        __explore.jumpTo(id,{instant:true}); frame();
        const before=cam.position.clone();
        if(before.distanceTo(new T.Vector3(...orbit.pos))>.1) throw Error('Clamped '+id);
        click('[data-mode="walk"]'); click('#walk-preset'); frame();
        const p=cam.position.clone(), [x,z]=sceneToSurvey(p.x,p.z);
        if (Math.hypot(x-harbour.start[0],z-harbour.start[1])>harbour.start[2]+.01)
          throw Error('Distant walk preset '+id);
        state.stick.z=1;
        const climb=id==='yuen-shin-park';
        for(let n=0;n<(climb?160:12);n++) stepWalk(.025);
        if(climb && (cam.position.y-p.y<2.4 || p.distanceTo(cam.position)<13.5))
          throw Error('Yuen Shin preset stalled before the spiral crossing');
        state.stick.z=0;
        if(p.distanceTo(cam.position)<.5 || state.mode!=='walk') throw Error('Blocked start '+id);
        click('[data-mode="orbit"]'); frame();
        if(before.distanceTo(cam.position)>.05) throw Error('Lost camera at '+id);
      }
      __explore.jumpTo('tai-po-centre-bridge',{instant:true}); frame();
      click('[data-mode="walk"]'); click('#walk-preset'); frame();
      let steps=0, length=0;
      function traverse(name,line,level) {
        const eye=pose(line[0],level), next=eye.clone();
        for(const [e,s] of line.slice(1)) {
          const dest=pose([e,s],0), x=eye.x, z=eye.z;
          const dist=Math.hypot(dest.x-x,dest.z-z), n=Math.ceil(dist/.071);
          for(let i=1;i<=n;i++){
            next.set(x+(dest.x-x)*i/n,eye.y,z+(dest.z-z)*i/n);
            if(!tryWalk(eye,next))throw Error('Blocked '+name+' at '+sceneToSurvey(next.x,next.z));
            steps++;
          }
          length+=dist/.55;
        }
        return (eye.y-walkEye(eye.x,eye.z))/.55;
      }
      function both(name,path,h,end) {
        const last=traverse(name,path,h);
        if(end!=null && Math.abs(last-end)>.3) throw Error('Wrong arrival level '+name+' '+last);
        const returned=traverse(name,path.slice().reverse(),last);
        if(Math.abs(h-returned)>.3) throw Error('Wrong return level '+name+' '+returned);
      }
      const decode=(row,unit=4,offset=0)=>{
        let e=0,s=0;
        const pts=[];
        for(let i=offset;i<row.length;i+=2)pts.push([(e+=row[i])/unit,(s+=row[i+1])/unit]);
        return pts;
      };
      const way=i=>decode(west.footways[i],4,1);
      const span=i=>decode(west.spans[i]);
      const fo=id=>decode(pak.walks.find(w=>w[0]===id)[3],10);
      // Do not teleport between the bank paths, stairs and upper decks.
      both('Centre stairs',[[-3619,-1784.85],[-3603.8,-1784.4],[-3603.9,-1779.41],[-3615.77,-1779.41],
        [-3615.77,-1775.26],[-3599.5,-1775.26],[-3601,-1670.3],[-3590,-1670.3],[-3584.8,-1666],
        [-3588.3,-1662.2],[-3591,-1661],[-3599,-1661],[-3601.1,-1657.2],[-3610.1,-1656.9]],4.12,4.12);
      both('River stairs',[[-3600,-1760],[-3599.9,-1741.7],[-3615.77,-1741.7],[-3615.77,-1737.25],
        [-3597.9,-1737.25],[-3597.7,-1739.3],[-3577,-1739.3]],10.3,4.12);
      both('Centre riverbank',data.townPaths[535][1],4.12,4.57);
      for(const z of [-1740.83,-1739.09]) {
        both('Riverbank edge',[[-3610.7,z],[-3598,z]],4.12,4.65);
      }
      both('Middle lift approach',[[-3597.7,-1739.3],[-3597.9,-1737.25],[-3595.1,-1736.8]],4.65,4.65);
      both('Pavement below',[[-3640,-1785],[-3620.6,-1784.9],[-3602.2,-1784.3],[-3560,-1784.8]],4.12,4.12);
      both('Tai Po Tai Wo Road',[[-3650,-1765],[-3550,-1765]],4.2,4.2);
      both('Upper lift doors',[[-3594.6,-1779.4],[-3599.4,-1779.7],[-3599.9,-1736.8],
        [-3595.1,-1736.8],[-3599.9,-1736.8],[-3600.8,-1674],[-3595.7,-1674.1]],10.3,10.3);
      both('West bank',[...data.townPaths[849][1].slice(3),[-3292.9,-1648.2],[-3237.8,-1609.8],
        [-3233.1,-1603.9],[-3230.6,-1597.6]],4.12,5.18);
      both('Kwong Fuk',[[-3061.4,-1588.5],[-3044.1,-1606.9],[-3000.5,-1668.8],[-2980.3,-1696.7]],4.12,4.12);
      both('Kwong Fuk Bridge arcade',[[-4090.5,-1694],[-4093.5,-1693],[-4074.875,-1637.5],[-4071.5,-1638.5]],6.79,6.47);
      both('Ting Kok stairs',[[-4093,-1701.3],[-4087.82,-1702.1],[-4085.36,-1694.77],[-4084.76,-1692.87],[-4083.75,-1691.25]],6.51,4.12);
      both('Po Yick stairs',[[-4072.25,-1640.75],[-4069.67,-1641.72],[-4063.36,-1643.81],[-4065.13,-1648.96],[-4065.5,-1649.75]],6.6,4.12);
      both('Garden west',[...way(91),...way(492),[-4051.36,-1653.34],[-4051.87,-1654.46]],4.15,4.12);
      both('Garden east',[...way(159),...way(493)],4.12,4.12);
      both('Garden south',[...way(494),...way(58)],4.12,4.12);
      both('Kam Shan Road',[...way(299),...way(298).slice(0,2),...way(296),...way(297)],harbourFloor(...way(299)[0]),24.25);
      for(const [a,b] of [[295,294],[292,293],[426,425],[277,276]]) both('Village '+a,[...way(a),...way(b)],harbourFloor(...way(a)[0]),harbourFloor(...way(b).at(-1)));
      both('Kam Shan entrance',[[-4627.25,-1487.5],[-4621.5,-1488.16],[-4619.46,-1478.06],[-4617,-1466.75],[-4624,-1464.15]],harbourFloor(-4627.25,-1487.5));
      both('Lam Tsuen',[[-4034.9,-1771.3],[-4045.8,-1769.3],[-4050.4,-1765.8],[-4065.3,-1744.9],
        [-4082.2,-1719.9],[-4089.8,-1710.5],[-4094,-1705.6],[-4093,-1701.3],...span(0),
        [-4070.5,-1636.3],[-4069,-1633.1],[-4062.5,-1613.6],[-4061,-1607.4]],4.17,4.18);
      // Walk the shaded approach, every landing, the summit, then back
      // down the other side. Check each side of the centre handrail.
      const path=i=>data.townPaths[i][1];
      both('Yuen Shin outer',[...path(1330),...path(1352),...path(1444)],4.12,4.9);
      both('Yuen Shin spiral',[...path(1382),...path(1383),...path(1421)],7.9,13.82);
      both('Lookout stairs',[[-2962.5,-1697.4],[-2954.4,-1694],[-2948.45,-1692.1],[-2943.86,-1690.51],
        [-2938.9,-1688.8],[-2935.9,-1688.5],[-2933.06,-1686.85],[-2928.2,-1685.05],[-2924.64,-1683.77],
        [-2919.8,-1681.77],[-2917.84,-1682.15]],4.12,13.82);
      both('Lookout steps north',[[-2962.5,-1697.4],[-2953.6,-1696],[-2947.7,-1694.1],[-2943.2,-1692.6],
        [-2938.2,-1690.8],[-2935.9,-1690.5],[-2932.4,-1688.9],[-2927.55,-1687.1],[-2924,-1685.8],
        [-2919.06,-1683.8],[-2917.7,-1683.1]],4.12,13.82);
      both('Spiral crossing',[[-2935.9,-1688.5],[-2935.9,-1690.5]],8.8,8.8);
      both('Lookout arch',[[-2911.6,-1687.6],[-2911.26,-1683.84],[-2910.9,-1680.2]],13.82,13.82);
      const westBank=[[-2963.37,-1658.76],[-2967.04,-1657.53],[-2968.87,-1656.92],[-2972.54,-1655.69],
        [-2975.84,-1655.08],[-2976.86,-1653.56],[-2979.03,-1650.29],[-2980.18,-1648.56]];
      both('Yuen Shin west',[...path(1351),...westBank,[-2973.76,-1644.59],[-2957.68,-1635.72],
        [-2941.61,-1627.32],[-2933.8,-1623.35],[-2920.52,-1619],[-2915,-1616.68],
        [-2880.94,-1602.42],[-2874.13,-1600.43]],4.12);
      both('Yuen Shin riverside',[...path(1351),...path(1359),...path(1445),[-2880,-1612.58],
        [-2878.63,-1610.05],[-2879.1,-1607.5],[-2880,-1605],[-2881,-1602.4],[-2860,-1595.94],
        [-2822,-1585.23],[-2798.6,-1580.61],[-2792.94,-1579.7],[-2783.6,-1578.1],[-2779.77,-1581.79],
        [-2774.8,-1589.18],[-2769.9,-1586.2],[-2766.1,-1583.8]],4.12,4.21);
      both('Yuen Shin footway',[[-2821.2,-1346.2],[-2830.8,-1425.8],[-2832.6,-1453.8],[-2834.4,-1484.1],
        [-2832.76,-1503.8],[-2820.3,-1612.8],[-2810.6,-1627],[-2770.4,-1601],[-2769.4,-1599.1],
        [-2774.8,-1589.18],[-2769.9,-1586.2]],4.35,4.21);
      both('Park bend',path(1497),7.23,4.47);
      both('Yuen Shin south',[[-2811.8,-1490.5],[-2818.6,-1483.8],[-2821,-1479.9],[-2825.9,-1468],[-2827.7,-1462.3],
        [-2833,-1461.7],[-2834.4,-1484.1],[-2832.76,-1503.8],[-2827.3,-1552]],4.12,7.23);
      // The angled timber bridge must open onto the spiral. Following
      // only the helical centreline misses any railing across its entry.
      // Walk beneath the entrance, ascend the two returns, then turn
      // inland on the level deck. The endpoint on the coast is at grade.
      const pier=[[-2473.9,-1618.2],[-2467.5,-1623.3],[-2474.91,-1630.63],[-2482.5,-1622.86],
        [-2481.16,-1621.57],[-2477.64,-1624.8],[-2475.86,-1626.6],[-2474.99,-1627.12],
        [-2474.42,-1626.63],[-2474.9,-1625.63],[-2481.3,-1619.2],[-2482.8,-1618.85],
        [-2483.01,-1619.44],[-2480.77,-1621.94],[-2479.27,-1623.41]];
      const tower=[...pier,[-2488,-1632.7],[-2499,-1644]];
      for(let j=0;j<=144;j++) {
        const t=j/144, a=.8+5.5*Math.PI*t, r=14.98-6.9*t;
        tower.push([-2514+Math.cos(a)*r,-1661+Math.sin(a)*r]);
      }
      const top=.8+5.5*Math.PI;
      tower.push([-2514+5.85*Math.cos(top),-1661+5.85*Math.sin(top)]);
      both('Spiral Lookout Tower',tower,4.265,22.43);
      both('Covered platform',[[-2488,-1632.7],[-2479.27,-1623.41],[-2474.65,-1618.83],[-2476.78,-1616.7]],7.63,7.63);
      both('Pergola steps',[[-1199.23,-1764.36],[-1208.2,-1775.1],[-1211.41,-1778.94]],4.227,4.227);
      both('South bank walk',way(98),8.11,7.72);
      both('Hiu Wan Road',way(768),4.12,6.66);
      both('Kwong Fuk shaded ramp',way(921),5.52,4.12);
      // At a stacked crossing a valid step count alone can hide an
      // accidental jump to the deck overhead or to a terrain sample.
      for(const [e,s,y] of [[-2823.4,-1585.64,2.04],[-2823.4,-1585.64,7.23],[-2909.4,-1671.3,13.82],
        [952.7,3588.25,16.18],[940.8,3604.85,15.89],[575.1,3208.9,15.57],[-392.3,4808.8,13.83]]) {
        const h=harbourFloor(e,s,y);
        if(!Number.isFinite(h) || Math.abs(h-y)>.15) throw Error('Wrong deck '+[e,s,h,y]);
      }
      both('Shan Tong south',[[-3513,-794.5],[-3510.25,-791.25],[-3508.91,-793.33],[-3507.38,-794.51],
        [-3500.78,-799.59],[-3499.39,-800.66],[-3498.26,-798.93],[-3496.94,-796.91],[-3493.49,-791.48],
        [-3492.61,-790.2]],harbourFloor(-3513,-794.5),8.66);
      both('Shan Tong north',[[-3554,-846],[-3556.29,-841.92],[-3554.3,-836.23],[-3553.64,-830.68],
        [-3554.13,-827.82],[-3554.85,-823.63]],harbourFloor(-3554,-846),6.77);
      both('Shan Tong east',[...way(447),...way(6),...span(2),...way(705)],harbourFloor(...way(447)[0]));
      both('Shan Tong west',[...way(45),...way(791).reverse(),...span(3),[-3500,-798.5],[-3495.2,-789.4]],harbourFloor(...way(45)[0]));
      both('Tai Po stadium',decode(west.lanes[559],4,1),4.14);
      both('Fo Chun Road',fo(766467405),harbourFloor(...fo(766467405)[0]));
      both('Fo Yin Road',[[331.2,502.6],[334.7,498.1],[343.2,488],[391.7,525.5],[490.8,602.7],
        [496.7,602.6],[504,603.4],[511.4,605.4],[519.3,610.3],[501,634.4],[495,642.3],
        ...fo(766467396).slice(9),[469.4,713.9],[465.6,719.1],[450.9,708.9],[405.6,769.2],
        [393.5,785.3],[376,808.8]],.98);
      // Cross the lower approach away from the centreline. A mismatch
      // between the two end normals leaves a triangular gap on the bend.
      for(const side of [-1,1]) {
        const along=[[851.9,3545.85],[853.2,3544.5],[854.1,3542.62]];
        both('Twin Bridges landing',along.map(([x,z])=>[x+side*.78,z+side*.43]),14.2,14.27);
      }
      both('Twin Bridges',[[853.2,3544.5],[855.4,3539.9],[858.9,3535.5],[860.8,3533.6],[858.1,3531],
        [852.2,3525],[854.6,3523.8],[858.7,3521.7],[863.2,3520.7],[864.4,3519.1],[868.6,3514],
        [873.7,3519.7],[1031.7,3656.8],[1034.2,3659],[1032.5,3661.2],[1030.3,3661.6],
        [1025,3667.7],[1020.5,3672.7],[1019.6,3675.1],[862,3534.6],[860.8,3533.6],
        [854.5,3527.5],[838.1,3513],[812.6,3490.8],[810.8,3489.2],[571.1,3279.8],
        [562.1,3272.6],[560.2,3270.8]],14.20,15.16);
      both('Ma On Shan riverside',[[1034.2,3659],[1038,3654.8],[1039.8,3649.2],[1057.4,3627.9],[1061.6,3622.8],
        [1099.5,3580.7],[1196.8,3472],[1332.3,3321.7],[1347.6,3304.6],[1433.2,3208.8]],15.85,4.44);
      both('Sha Tin riverside',[[-471.1,4796.1],[-444.2,4766.3],[-438.7,4767.5],[-434.2,4771.6],[-344.7,4851.2],
        [-341.3,4854.4],[-339.4,4856.9],[-327.2,4868.9],[-318.7,4869.2],[-314.1,4863.9],
        [111.9,4378.5],[115.5,4373.1],[133.2,4355.5],[137.7,4356.2],[142.9,4352],
        [587.9,3845.7],[796.2,3607.4],[847.8,3550.4],[853.2,3544.5]],14.16,14.20);
      both('Sports Institute',[[-473.9,4811.6],[-475.5,4808.4],[-477.6,4798.5],[-475.5,4792.2],[-448.6,4762.7],
        [-446.9,4760.6],[-441.4,4758.2],[-419.4,4734.7],[-411.9,4721.7],[-389.6,4728.4],
        [-384.6,4731.7],[-380.9,4739.5],[-378.8,4784.4],[-375.6,4790.7],[-369.3,4793.2],
        [-300.2,4788.6],[-296.1,4785.2],[-295.1,4780.5],[-280.3,4788.1],[-261.9,4785.5],
        [-238.3,4763.5],[-164.4,4682]],14.1);
      both('Fo Tan footway',[[-471.1,4796.1],[-401.4,4857.2],[-390.3,4867],[-381.6,4874.7],
        [-370.4,4884.7],[-369.3,4885.6],[-368.1,4886.7],[-367,4887.6],[-365.8,4886.3],
        [-356.9,4876.2],[-341.5,4859.8],[-339.4,4857.4],[-339.4,4856.9],[-341.3,4854.4]],14.16,14.69);
      both('Fo Tan bank',[[-390.3,4867],[-391.3,4867.9],[-392.1,4868.9],[-393.6,4870.3],
        [-387.4,4879.3],[-430.1,4842.6]],13.97,14.16);
      both('Ma On Shan bank south',[[1034.2,3659],[1032.5,3661.2],[1030.3,3661.6],[1025,3667.7],
        [1020.5,3672.7],[1017.9,3675.6],[1007.2,3688.3],[972.5,3717.1],[933.5,3760.1],[924.6,3770],
        [807.6,3900],[705.6,4013.5],[703.6,4016.2]],15.85,13.94);
      both('Fo Tan upper west',[[-471.1,4796.1],[-471.9,4798.3],[-471.9,4801.4],[-471.2,4804.6],
        [-468.4,4808.6],[-460.7,4814.8],[-447.7,4822.5],[-393.6,4870.3],[-392.1,4868.9],
        [-391.3,4867.9],[-390.3,4867]],14.16,13.97);
      both('Fo Tan rowing loop',[[-393.6,4870.3],[-384.4,4882],[-380.7,4889.4],[-380.1,4895.7],
        [-380.8,4899.3],[-378.9,4899.9],[-375.4,4901.1],[-373.4,4901.6],[-371.4,4894.6],
        [-367,4887.6],[-365.8,4886.3]],14.65,14.85);
      both('Fo Tan opposite bank',[[-478.9,4788.9],[-452.3,4759.1],[-448.6,4762.7],[-444.2,4766.3]],14.16,14.16);
      both('Twin Bridges northwest',[[892.4,3474.6],[882.7,3486],[862.4,3509.8],[867,3513.7],[873.7,3519.7]],14.8,15.90);
      both('Shui Chong Street long leg',[[587.8,3231.4],[581.7,3222.7],[583.2,3221.4],[590.1,3214.4],[654.3,3147.8],
        [727.5,3062.5],[732.1,3057],[743.3,3042.9],[755.7,3012.6]],13.97,14.1);
      const tunnel=[[-31.11,3989.05],[-29.58,3996.28],[28.37,4045.27]];
      both('Penfold Park access',[[-19.76,3965.8],[-15.63,3969.05],[-17.35,3971.89],...tunnel,
        [29.41,4046.15],[40.75,4055.46],[46.02,4060.19],[49.46,4063.07],[47.59,4065.5],[40,4075],[56,4112],[54,4132],[95,4157]],15.1,14.05);
      // Walk each lane through the gate. Cross the divider only beyond
      // its ends, at the foot of the steps and the upper plaza.
      const penfold=(u,v)=>[-29.58+(57.95*u-48.99*v)/Math.hypot(57.95,48.99),
        3996.28+(48.99*u+57.95*v)/Math.hypot(57.95,48.99)];
      const stairStart=harbourStart(-16.46,3971.42,2,15.16);
      if(!stairStart || stairStart.ds<.7 || stairStart.de>-.6)
        throw Error('Grandstand preset faces away from the stairs');
      both('Park stair lanes',[penfold(76,0),penfold(76,-1.2),penfold(102.8,-1.2),
        penfold(102.8,.85),penfold(76,.85)],9.96,9.96);
      both('Grandstand stair lanes',[penfold(-7.78,-27.5),penfold(-7.78,-4),
        penfold(-5.5,-4),penfold(-5.5,-27.5)],15.16,15.16);
      // Sample more finely than a tread. Count distinct risers and
      // reject a missing step, vertical jump or drop to a lower path.
      function checkFlight(name,line,h,expected) {
        let risers=0;
        for(let j=1;j<line.length;j++) {
          const [x,z]=line[j-1], dx=line[j][0]-x, dz=line[j][1]-z;
          const n=Math.ceil(Math.hypot(dx,dz)/.05);
          for(let k=1;k<=n;k++) {
            const y=harbourFloor(x+dx*k/n,z+dz*k/n,h);
            const rise=Math.abs(y-h);
            if(!(rise<.18)) throw Error('Missing tread on '+name+' '+[j,x+dx*k/n,z+dz*k/n,y,h]);
            if(rise>.06) risers++;
            h=y;
          }
        }
        if(risers!==expected) throw Error(name+' has '+risers+' risers');
      }
      checkFlight('Northern return',[[-3604,-1775.26],[-3615.77,-1775.26],[-3615.77,-1779.41],[-3605.2,-1779.41]],10.3,48);
      checkFlight('River return',[[-3604,-1741.7],[-3615.77,-1741.7],[-3615.77,-1737.25],[-3604.15,-1737.25]],10.3,48);
      checkFlight('South steps',[[-3597.9,-1670.3],[-3590,-1670.3],[-3584.8,-1666],[-3588.3,-1662.2]],10.3,36);
      checkFlight('Park lower flights',[[-2958.9,-1695.54],[-2954.4,-1694],[-2948.45,-1692.1],
        [-2943.86,-1690.51],[-2938.9,-1688.8],[-2935.9,-1688.5]],4.24,28);
      checkFlight('Western garden',westBank.slice(0,4),6.9,20);
      checkFlight('Seaward returns',pier.slice(4),4.21,22);
      checkFlight('Yuen Shin lower bend',[[-2883.28,-1619.5],[-2880,-1612.58],[-2878.63,-1610.05],
        [-2879.1,-1607.5]],4.57,12);
      checkFlight('South bank',[[-2827.2,-1463.5],[-2824.8,-1469.27],[-2819.18,-1482.92]],6.45,14);
      checkFlight('Twin Bridges upper',[[862.72,3520.47],[864.46,3519.43]],15.44,3);
      checkFlight('Twin Bridges lower',[[855.4,3539.9],[857.5,3537.3]],14.37,8);
      checkFlight('Fo Tan bank',[[-391.3,4867.9],[-392.1,4868.9]],14.08,2);
      checkFlight('Grandstand steps',[penfold(-7.78,-26),penfold(-7.78,-5)],15.16,30);
      checkFlight('Park entrance steps',[penfold(78,.85),penfold(91,.85)],9.96,27);
      // Check both access and exclusion. A route can pass along the
      // correct centreline even if a walker can cut through a handrail.
      for(const [x,z,h] of [[-2951.03,-1694.075,6.11],[-2959.85,-1693.03,4.24],[-4063.58,-1647.29,5.1],
        [-4065.32,-1646.69,5.1],[-457.155,4782.513,14.16],[...penfold(89,-.44),13.3],
        [...penfold(94,-.44),14.05],[...penfold(96.4,2.24),14.05],[...penfold(-6.84,-23),14.3],
        [...penfold(98,-2.1),14.05],[-4620.145,-1477.918,16.42],[-4618.775,-1478.202,16.42],
        [862.91,3518.813,15.6],[864.27,3521.087,15.6],[855.614,3537.925,15],[857.286,3539.275,15],
        [-390.802,4869.118,14.25],[-392.598,4867.682,14.25],[-4458.2,-1494,9.624],[-4456.8,-1494,9.624],
        [-4463.974,-1424.545,28.964],[-4462.575,-1424.495,28.964],
        [-1206.297,-1776.69,4.55],[-1210.103,-1773.51,4.55],[-2480.25,-1621.35,7.63],[-2473.36,-1617.53,7.63],
        [-3610.5,-1773.9,9.29],[-3610,-1780.77,7.14],[-3609.4,-1735.89,7.005]]) {
        if(harbourFloor(x,z,h)!=null) throw Error('Walkable railing or gate post at '+[x,z]);
      }
      const start=harbourStart(-2951.03,-1694.075,2);
      if(!start || Math.hypot(start.e+2951.03,start.s+1694.075)<.7 || Math.abs(start.h-6.11)>.17)
        throw Error('Start on the lookout divider');
      for(const [x,z,h] of [[-2951.35,-1693.06,6.11],[-2950.72,-1695.08,6.11],[-4064.45,-1646.99,5.1],
        [-458.27,4781.51,14.16],[-3602.22,-1765,4.2],[-3616.9,-1775.8,8.28],[-3616,-1775,8.28],
        [-4619.46,-1478.06,16.42],[-4620.46,-1483.12,15.23],[-4618.69,-1474.5,17.23],
        [-4086.71425,-1697.22160,5.32],[-4086.20558,-1698.86788,5.32],
        [-4048.26875,-1645.13657,4.86],[-4050.97753,-1650.35174,4.86],[-3985.99676,-1668.94318,4.96],
        [-4031.76149,-1617.39342,4.965],[-4513.51323,-1468.11448,19.15],[-4534.23706,-1461.88689,21.24],
        [-4523.24859,-1460.46176,21.42],[-4536.07288,-1467.74005,19.69],[-4462.75,-1422.24751,29.505],
        [-2479.27,-1623.41,7.63],[-2479.27,-1623.41,4.21],[-2488,-1632.7,7.63],
        [-3610.5,-1775.26,9.29],[-3610,-1779.41,7.14],[-3610.5,-1741.7,9.155],[-3609.4,-1737.25,7.005]]) {
        if(!(Math.abs(harbourFloor(x,z,h)-h)<.04)) throw Error('Lost stair or lower path at '+[x,z]);
      }
      both('Tunnel lift doors',[[-35.1,3992.72],[-33.71,3990.77],...tunnel,
        [31.04,4041.92],[32.13,4042.89],[33.66,4044.17]],9.96,9.96);
      both('Park lift ramp',[[33.88,4043.86],[35.77,4045.51],[49.23,4056.5],
        penfold(103.5,-3.8),penfold(103.5,0),[52.63,4066.13]],12.79,14.07);
      both('Racecourse lift',[[-35.62,3992.37],[-36.84,3993.79],[-60.12,4021.96],[-63.87,4018.42],
        [-57.38,4010.57],[-32.77,3980.83],[-19.76,3965.8]],14.67,15.1);
      // A height index can succeed even if a turf triangle spans a stair
      // well. Check the rendered surfaces above each flight and the track.
      const crowns=mapRuntime.scene.getObjectByName('tai-po-gardens');
      crowns.updateWorldMatrix(true,false);
      const headroom=new T.Raycaster();
      headroom.far=1.95*.55;
      for(const p of [[-2833.3,-1465.7],[-2834.2,-1481.3],[-2814.7,-1621]]) {
        const h=harbourFloor(...p);
        if(!Number.isFinite(h)) throw Error('No deck beneath crown '+p);
        headroom.set(pose(p,h-1.62),new T.Vector3(0,1,0));
        if(headroom.intersectObject(crowns,false).length) throw Error('Low branch at '+p);
      }
      const skins=['needle-hill-west-ridge','sha-tin-racecourse'].map(name=>mapRuntime.scene.getObjectByName(name));
      for(const mesh of skins) mesh.updateWorldMatrix(true,false);
      const ray=new T.Raycaster(), down=new T.Vector3(0,-1,0);
      for(const [a,b] of [[[-17.35,3971.89],tunnel[0]],[[29.41,4046.15],[46.02,4060.19]],
                          [[35.77,4045.51],[49.23,4056.5]]]) {
        for(let j=1;j<12;j++) {
          const sample=a.map((v,i)=>v+(b[i]-v)*j/12);
          ray.set(pose(sample,21),down);
          if(ray.intersectObjects(skins,false).length) throw Error('Covered well '+sample);
        }
      }
      ray.set(pose([0,4021.29],21),down);
      if(!ray.intersectObject(skins[1],false).length) throw Error('Missing racecourse over tunnel');
      if(harbourStart(0,4021,5)) throw Error('Can enter the tunnel through the turf');
      both('Penfold Park',[[95,4157],[119,4161],[147,4148],[162,4128],[174,4090],
        [172,4066],[179,4052],[187,4050],[209,4066],[215,4053],
        [224,4048],[238,4046],[250,4028],[298,3972],[314,3965],
        [327,3975]],14.05);
      both('Tolo Highway',[[560.2,3270.8],[558.6,3261.3],[559.6,3257],[565.5,3246.8],[568.6,3241.9],
        [568.5,3239.1],[578.2,3226.6],[581.7,3222.7],[576.9,3217.6],[574.5,3213.1],[575.1,3208.9],[579.9,3203.8],[607,3182.2],
        [612.2,3177.2],[648.9,3142.5],[650.9,3140.7],[620.9,3112],[622.2,3110.5],[655.6,3069.3],[658.4,3064.9]],15.16,17.10);
      // Approach from both sides of each flared abutment. A central
      // probe misses wedges between independently offset deck edges.
      for(const [x,z,h,u,v] of [[579.9,3203.8,15.83,7.8,-6.2],[655.6,3069.3,17.49,15.8,-19.4]]) {
        for(const side of [-1.76,1.76]) {
          const p=t=>[x+(t*u-side*v)/Math.hypot(u,v),z+(t*v+side*u)/Math.hypot(u,v)];
          both('Tolo Highway ramp edge',[p(-.42),p(.42)],h,h);
        }
      }
      both('Plover Cove passage',[[-3105.5,-1534.1],[-3100.3,-1529.2],[-3091.2,-1520.3],[-3082.2,-1519.6],
        [-3050.5,-1489.6],[-3042.6,-1482.1],[-3039.4,-1479.4]],4.14,4.14);
      both('Plover Cove Road',[[-3115.5,-1535.8],[-3104.3,-1524.9],[-3097,-1517.1],[-3050.7,-1473.3],[-3049.2,-1472]],4.2,4.2);
      // Cross the tidal outlet and take both branches at the garden.
      // A guard rail used to cut through the path at the western fork.
      both('Tai Po Kau outlet',[[-1627,-460.1],[-1667,-462.1],[-1688.9,-462.5],
        [-1725.9,-469.1],[-1741,-472.6],[-1765.7,-484.9]],4.16,4.17);
      both('Tolo Harbour Garden',[[-1726.8,-464.7],[-1725.9,-469.1],[-1722.2,-478.7],
        [-1715.2,-486.5],[-1707.2,-489.8],[-1696.4,-488.8],[-1685.6,-480.5],
        [-1683,-472.5],[-1682.9,-458.6]],4.31,4.31);
      both('Garden shelter',[[-1704.9,-465.35],[-1702.26,-476.05],[-1711,-480]],4.17,4.225);
      // Test the six supports under the fascias, not the corners of
      // the overhanging roof. Keep the way through the centre clear.
      for(const [e,s] of [[-1703.25,-478.55],[-1704.9,-476.45],[-1703.9,-473.95],
        [-1701.25,-473.55],[-1699.6,-475.65],[-1700.6,-478.15],[-1658,-382]]) {
        if(harbourFloor(e,s)!=null) throw Error('Walkable post or tidal channel at '+[e,s]);
      }
      // Check the rendered faces on the local terrain datum. A shared
      // water material must preserve four separate levels and upward winding.
      for(const [mesh,points] of [
        ['tai-po-kau-water',[[-1602,-156,4.21],[-1480,-71,5.64],[-915,-286,4.24],[-1658,-382,-.83]]],
        ['tolo-beaches',[[-1702.26,-476.05,7.635],[-1627.46,-101.29,22.5],
          [-1610.37,-76.08,22.6],[-1605.4,-96,15.4],[-1662,-113,11]]],
      ]) {
        const target=mapRuntime.scene.getObjectByName(mesh);
        target.updateWorldMatrix(true,false);
        for(const [e,s,h] of points) {
          ray.set(pose([e,s],26),down);
          const hit=ray.intersectObject(target,false)[0];
          if(!hit || Math.abs(hit.point.y/.55-h)>.16)
            throw Error('Unexpected surface at '+[mesh,e,s,h,hit?.point.y/.55]);
        }
      }
      // Keep the 12 m relief off both tracks outside the tunnel mouths.
      for (const p of railLine) {
        const [e,s]=sceneToSurvey(p.x,p.z);
        if (e<-1700 || e>-821 || (e>-1326 && e<-1009)) continue;
        for (const offset of [-4.9,0,4.9]) {
          if (harbourHeight(e,s+offset)*.55>=p.y)
            throw Error('Buried East Rail approach at '+[e,s,offset]);
        }
      }
      const egret=decode(west.lanes[815],4,1);
      both('Lake Egret lane',egret,harbourFloor(...egret[0]),harbourFloor(...egret.at(-1)));
      both('Tolo Pond waterfront',[[-855,-413.57],[-954,-469.35]],4.16,4.16);
      both('Pak Shek Kok Landing',[[402,533.5],[410,524.6],[443.5,550.6],[435.7,559.7]],harbourFloor(402,533.5));
      return [steps,Math.round(length),local.length];
    }""")
    print('District walks passed', stats, 'steps, metres and local estate starts')
    lift = '#passage-card button:first-child'
    for e, s, street in [(-3594.6, -1779.4, 6), (-3595.1, -1736.8, 4.65), (-3595.7, -1674.1, 5.12)]:
        page.evaluate("""([e,s])=>{
          const [x,z]=surveyToScene(e,s);
          cam.position.set(x,10.3*.55+walkEye(x,z),z); frame();
        }""", [e, s])
        for label, h in [('Street level', street), ('Footbridge', 10.3)]:
            assert page.locator(lift).inner_text() == 'Lift to '+label
            press(lift)
            assert page.evaluate('h=>Math.abs(cam.position.y-(h+1.62)*.55)<.02', h)
    press('[data-mode="orbit"]')
    print('Three Tai Po lift round trips passed')
    page.evaluate("__explore.jumpTo('penfold-tunnel',{instant:true}); frame()")
    press('[data-mode="walk"]')
    press('#walk-preset')
    # The terrain clamp also runs when the camera is moving. Exercise it at
    # every step in both directions, including the turn at the stair foot.
    page.evaluate("""()=>{
      frame();
      state.stick.z=1;
      function roundTrip(path) {
        for (const [e,s,h] of [...path.slice(1),...path.slice(0,-1).reverse()]) {
          const [x,z]=surveyToScene(e,s);
          const dx=x-cam.position.x,dz=z-cam.position.z,len=Math.hypot(dx,dz);
          const n=Math.ceil(len/.08);
          state.yaw=Math.atan2(dx,dz);
          for(let i=0;i<n;i++) {
            const y=cam.position.y;
            stepWalk(len/n/3.4);
            protectCamera();
            if(Math.abs(cam.position.y-y)>.12) throw Error('Jump during walk '+cam.position.toArray());
          }
          if(Math.hypot(cam.position.x-x,cam.position.z-z)>.02 ||
             Math.abs((cam.position.y-walkEye(x,z))/.55-h)>.2)
            throw Error('Missed walk landing '+[e,s,h,cam.position.toArray()]);
        }
      }
      // Walk straight from the preset. A centreline snap used to face
      // away from the divider and block the first descent.
      const origin=cam.position.clone();
      for(let j=0;j<32;j++) {stepWalk(.025);protectCamera()}
      if(cam.position.y>origin.y-.55) throw Error('Preset missed the first flight');
      cam.position.copy(origin);
      roundTrip([[-16.05,3971.77,15.16],[-31.11,3989.05,9.96],[-29.58,3996.28,9.96],
        [28.37,4045.27,9.96],[29.41,4046.15,9.96],[40.75,4055.46,14.05],
        [46.02,4060.19,14.05],[52.63,4066.13,14.07]]);
      // The same camera clamp runs on top of and below the Yuen Shin
      // road crossing, and on the raised shelf on the eastern river bank.
      for (const path of [
        [[-2883.8,-1620.6,4.6],[-2880,-1612.58,2.85],[-2878.63,-1610.05,2.67],[-2879.1,-1607.5,2.54],
          [-2880,-1605,2.24],[-2881,-1602.4,2.34],[-2860,-1595.94,2.04],[-2822,-1585.23,2.04]],
        [[-2963.37,-1658.76,6.9],[-2967.04,-1657.53,5.65],[-2968.87,-1656.92,5.65],
          [-2972.54,-1655.69,4.4],[-2975.84,-1655.08,4.35]],
        [[-2481.16,-1621.57,4.21],[-2477.64,-1624.8,4.21],[-2475.86,-1626.6,4.85],[-2474.99,-1627.12,4.85],
          [-2474.42,-1626.63,4.85],[-2474.9,-1625.63,4.85],[-2481.3,-1619.2,6.37],[-2482.8,-1618.85,6.37],
          [-2483.01,-1619.44,6.37],[-2480.77,-1621.94,7.63],[-2479.27,-1623.41,7.63],[-2488,-1632.7,7.63]],
        [[-2832.76,-1503.8,7.23],[-2827.3,-1552,7.23],[-2823.4,-1585.64,7.23]],
        [[952.7,3588.25,16.18],[1031.7,3656.8,15.85],[1034.2,3659,15.85]],
      ]) {
        const [e,s,h]=path[0], [x,z]=surveyToScene(e,s);
        cam.position.set(x,h*.55+walkEye(x,z),z);
        roundTrip(path);
      }
      state.stick.z=0;
    }""")
    for e, s, upper in [(-35.62, 3992.37, 14.67), (33.88, 4043.86, 12.79)]:
        page.evaluate("""([e,s,h])=>{
          const [x,z]=surveyToScene(e,s);
          cam.position.set(x,h*.55+walkEye(x,z),z); frame();
        }""", [e, s, upper])
        for label, h in [('Tunnel', 9.96), ('Street level', upper)]:
            assert page.locator(lift).inner_text() == 'Lift to '+label
            press(lift)
            assert page.evaluate('h=>{protectCamera();return Math.abs(cam.position.y-(h+1.62)*.55)<.02}', h)
    press('[data-mode="orbit"]')
    page.evaluate("__explore.jumpTo('cuhk-overview',{instant:true}); frame()")
    print('Penfold Park tunnel, stairs and two lift round trips passed')
