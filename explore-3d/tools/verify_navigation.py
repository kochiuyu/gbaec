"""Real mouse and multi-touch input against the instrumented campus scene."""

def verify_navigation(page, press, mobile):
    ev = page.evaluate
    ev("__explore.jumpTo('overview', {instant:true}); frame()")
    rect = page.locator('#viewport canvas').bounding_box()
    x, y = round(rect['x']+rect['width']/2), round(rect['y']+rect['height']/2)
    if ev('state.labelsOn'):
        press('#toggle-labels')
    ev('for (let i=0;i<30;i++) updateLabels()')

    def camera():
        return ev('[...controls.target.toArray(), controls.getDistance(), controls.getAzimuthalAngle(), controls.getPolarAngle()]')

    session = page.context.new_cdp_session(page)
    def touch(action, *points):
        session.send('Input.dispatchTouchEvent', {'type':'touch'+action, 'touchPoints':[
            {'id':i+1, 'x':a, 'y':b} for i,(a,b) in enumerate(points)]})
        if action == 'End':
            # Let Chromium finish the gesture before sending a new touch
            # sequence or tapping a toolbar control.
            ev('new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))')

    start = camera()
    if mobile:
        touch('Start', (x,y))
        touch('Move', (x+42,y+10))
        touch('End')
    else:
        page.mouse.move(x,y)
        page.mouse.down()
        page.mouse.move(x+42,y+10,steps=4)
        page.mouse.up()
    pan = camera()
    assert abs(pan[0]-start[0])+abs(pan[2]-start[2]) > 1, (start,pan)
    assert all(abs(a-b)<.001 for a,b in zip(start[3:],pan[3:])), (start,pan)
    if mobile:
        touch('Start',(x-48,y),(x+48,y))
        touch('Move',(x-76,y-27),(x+76,y+27))
        touch('End')
        turned = camera()
        assert abs(turned[4]-pan[4])>.1 and turned[3]<pan[3]*.8, (pan,turned)
        touch('Start',(x-56,y),(x+56,y))
        for i in range(1,3):
            touch('Move',(x-56,y+24*i),(x+56,y+24*i))
        touch('End')
        assert abs(camera()[5]-turned[5])>.08, (turned,camera())
    else:
        page.mouse.down(button='right')
        page.mouse.move(x+110,y+60,steps=6)
        page.mouse.up(button='right')
        turned = camera()
        assert abs(turned[4]-pan[4])>.1 and abs(turned[5]-pan[5])>.05
        page.mouse.wheel(0,-160)
        page.wait_for_function('d=>controls.getDistance()<d',arg=turned[3]*.9,timeout=6000)
        assert abs(camera()[0]-turned[0])+abs(camera()[2]-turned[2])>.1
        zoomed = camera()
        page.keyboard.press('ArrowRight')
        assert camera()[0] != zoomed[0]
    press('#map-tilt')
    ev('frame()')
    assert camera()[5]<.002 and page.inner_text('#map-tilt')=='3D'
    press('#map-tilt')
    press('#map-north')
    assert camera()[5]>.3 and abs(camera()[4])<.001
    before = camera()
    press('[data-mode="walk"]')
    press('#walk-preset')
    yaw = ev('state.yaw')
    if mobile:
        stick = page.locator('#move-stick').bounding_box()
        sx, sy = stick['x']+stick['width']/2, stick['y']+stick['height']/2
        touch('Start',(sx,sy))
        touch('Move',(sx+18,sy-23))
        touch('Start',(sx+18,sy-23),(x,y))
        touch('Move',(sx+18,sy-23),(x+54,y+25))
        # Chromium may coalesce the two pointers before the next frame.
        page.wait_for_function('a=>state.stick.x>.3 && state.stick.z>.3 && state.yaw<a-.1',
                               arg=yaw, timeout=6000)
        touch('Move',(sx,sy-80),(x+54,y+25))
        page.wait_for_function('state.stick.run',timeout=6000)
        touch('Cancel')
        page.wait_for_function('!state.stick.run && !state.stick.x && !state.stick.z',timeout=6000)
    else:
        page.mouse.move(x,y)
        page.mouse.down()
        page.mouse.move(x+50,y+15)
        page.mouse.up()
        assert ev('state.yaw')<yaw-.1
        press('#mouse-look')
        page.wait_for_function('!!document.pointerLockElement',timeout=6000)
        locked_yaw = ev('state.yaw')
        page.mouse.move(x+105,y+10)
        assert ev('state.yaw') != locked_yaw
        ev('document.exitPointerLock()')
        page.wait_for_function('!document.pointerLockElement')
        for key,sign in [('a',-1),('d',1)]:
            page.keyboard.down(key)
            delta = ev("""()=>{
              const p=cam.position.clone();
              stepWalk(.04);
              return cam.position.clone().sub(p).dot(cam.getWorldDirection(p).cross(cam.up).normalize());
            }""")
            page.keyboard.up(key)
            assert sign*delta > .12, (key,delta)
        page.keyboard.down('Shift')
        page.keyboard.down('w')
        assert ev('()=>{const p=cam.position.clone();stepWalk(.04);return p.distanceTo(cam.position)>.21}')
        ev("window.dispatchEvent(new Event('blur'))")
        assert ev('!state.keys.size')
        page.keyboard.up('w')
        page.keyboard.up('Shift')
    session.detach()
    press('[data-mode="orbit"]')
    assert all(abs(a-b)<.01 for a,b in zip(before,camera()))
    press('#toggle-labels')
    ev("__explore.jumpTo('overview', {instant:true});frame()")
    print('Map gestures and first-person controls passed', 'touch' if mobile else 'mouse and keyboard')
