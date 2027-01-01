"""Interaction test. Loads the CDN build as a data: module, the way Home Assistant hosts inline resources."""
import json, pathlib, base64
from playwright.sync_api import sync_playwright
root=pathlib.Path(__file__).resolve().parent.parent; R=lambda p:(root/p).read_text()
url='data:text/javascript;base64,'+base64.b64encode(R('dist/raum3d-card.cdn.js').encode()).decode()
html=f"""<!doctype html><meta charset=utf-8><style>body{{margin:0}}</style><div id=a style="height:760px"></div><script type=module>
await import({json.dumps(url)}); const c=document.createElement('raum3d-card');c.setConfig({{height:'760px',house:'demo',mode:'day'}});window.calls=[];window.S={R('examples/demo-states.json')};
window.mk=()=>({{states:{{...S}},language:'en',callService:(...a)=>calls.push(a)}});c.hass=mk();a.append(c);window.c=c;c.addEventListener('hass-more-info',e=>calls.push(['more',e.detail.entityId]));
setTimeout(()=>window.raum3dHouses={{demo:{R('examples/demo-house.json')}}},400)</script>"""
def route(r):
    u=r.request.url
    if 'jsdelivr' in u: r.fulfill(body=R('node_modules/three/build/'+u.split('/')[-1]),content_type='text/javascript',headers={'access-control-allow-origin':'*'})
    elif u.startswith('http://t.test'): r.fulfill(body=html,content_type='text/html')
    else: r.abort()
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=b.new_page(viewport={'width':393,'height':760},has_touch=True); err=[]; pg.on('pageerror',lambda e:err.append(str(e))); pg.on('console',lambda m:err.append(m.text) if m.type=='error' and 'Failed to load' not in m.text else None)
    pg.route('**/*',route); pg.goto('http://t.test/'); pg.wait_for_function("()=>window.c&&c._s",timeout=20000); pg.wait_for_timeout(800)
    ev=pg.evaluate
    def ok(n,c): print('ok  ' if c else 'FAIL',n); assert c,n
    pg.get_by_role('button',name='Living room').click(); pg.wait_for_timeout(1500); ok('label opens room',ev("()=>c._v.room")=='living')
    pg.locator('.dv',has_text='Floor lamp').click(); ok('tap toggles lamp',ev("()=>calls.at(-1)")==['light','toggle',{'entity_id':'light.living_floor_lamp'}])
    pg.locator('.dv',has_text='Blind').click(); ok('blind only opens details',ev("()=>calls.at(-1)")==['more','cover.living_blind'])
    n=ev("()=>calls.length"); m=pg.locator('.dv',has_text='Shelf lamp').bounding_box(); pg.mouse.move(m['x']+20,m['y']+20); pg.mouse.down(); pg.wait_for_timeout(750); pg.mouse.up(); pg.wait_for_timeout(100)
    ok('long press opens details, no toggle',ev("()=>calls.slice(%d)"%n)==[['more','light.living_shelf']])
    ev("()=>{S['light.living_shelf']={state:'unavailable',attributes:{friendly_name:'Shelf lamp'}};c.hass=mk()}"); ok('unavailable shown',pg.locator('.dv.na',has_text='unavailable').count()==1)
    pg.locator('.dv.na').click(); ok('unavailable lamp is not switched',ev("()=>calls.at(-1)")==['more','light.living_shelf'])
    a=ev("()=>c._s.project(1,0,1,'gf')"); pg.mouse.move(200,350); pg.mouse.down(); pg.mouse.move(320,360,steps=6); pg.mouse.up(); ok('drag rotates',a!=ev("()=>c._s.project(1,0,1,'gf')"))
    pg.get_by_role('button',name='Back').click(); pg.wait_for_timeout(1400); ok('back',ev("()=>c._v.mode")=='floor')
    q=ev("()=>c._s.project(8,0,2.6,'gf')"); pg.mouse.click(*q); pg.wait_for_timeout(1000); ok('tap on floor opens room',ev("()=>c._v.room")=='bed')
    ev("()=>c._go({mode:'floor'})"); ev("()=>{S['binary_sensor.bath_leak'].state='on';S={...S,'binary_sensor.bath_leak':{...S['binary_sensor.bath_leak']}};c.hass=mk()}"); ok('leak is red',pg.locator('.lb.bad',has_text='Water').count()==1)
    ev("()=>{c.remove()}"); pg.wait_for_timeout(300); ok('frees everything when leaving',ev("()=>c._s")is None); ev("()=>{document.getElementById('a').append(c)}"); pg.wait_for_function("()=>c._s",timeout=9000); pg.wait_for_timeout(500); ok('comes back',True)
    ev("()=>c._el.canvas.getContext('webgl2').getExtension('WEBGL_lose_context').loseContext()"); pg.wait_for_timeout(1800); ok('recovers from lost graphics context',ev("()=>!!c._s&&!c._el.canvas.getContext('webgl2').isContextLost()"))
    f=ev("()=>c._s.info.frame"); pg.wait_for_timeout(700); ok('idle draws nothing',f==ev("()=>c._s.info.frame"))
    ok('no errors '+str(err),not err); b.close()
