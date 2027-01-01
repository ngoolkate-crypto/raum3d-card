"""Renders the card with invented or given data: python3 test/shot.py house.json states.json outdir"""
import json, sys, pathlib, threading, http.server, functools
from playwright.sync_api import sync_playwright
house, states, out = (pathlib.Path(a) for a in sys.argv[1:4]); out.mkdir(parents=True, exist_ok=True)
root = pathlib.Path(__file__).resolve().parent.parent
html = """<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width"><style>body{margin:0;font-family:-apple-system,Roboto,sans-serif}ha-card{display:block}ha-icon{display:inline-block;width:20px;height:20px;border-radius:5px;background:currentColor;opacity:.75}</style><div id=a style="height:100vh"></div><script type=module>
import * as M from '/node_modules/@mdi/js/mdi.js';customElements.define('ha-icon',class extends HTMLElement{static observedAttributes=['icon'];connectedCallback(){this.r()}attributeChangedCallback(){this.r()}r(){const n=(this.getAttribute('icon')||'').replace(/^mdi:/,'').split('-').map(x=>x[0].toUpperCase()+x.slice(1)).join('');this.style.cssText='display:inline-grid;width:var(--mdc-icon-size,24px);height:var(--mdc-icon-size,24px)';this.innerHTML='<svg viewBox="0 0 24 24" fill=currentColor><path d="'+(M['mdi'+n]||(console.log('no icon',n),''))+'"/></svg>'}});
import '/dist/raum3d-card.js'; const c=document.createElement('raum3d-card');c.setConfig(Object.assign({height:'100vh',house:HOUSE},CFG));window.calls=[];window.S=STATES;
window.mk=()=>({states:{...window.S},language:'de',callService:(...a)=>calls.push(a)});c.hass=mk();document.getElementById('a').append(c);window.c=c;c.addEventListener('hass-more-info',e=>calls.push(['more',e.detail.entityId]))</script>"""
html = html.replace('HOUSE', house.read_text()).replace('STATES', states.read_text())
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
    def do_GET(self):
        if self.path.startswith('/t'):
            b=html.replace('CFG','{}').encode(); self.send_response(200); self.send_header('content-type','text/html'); self.end_headers(); self.wfile.write(b)
        else: super().do_GET()
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=str(root))); threading.Thread(target=srv.serve_forever,daemon=True).start()
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=b.new_page(viewport={'width':int(sys.argv[5]) if len(sys.argv)>5 else 393,'height':760},device_scale_factor=2); log=[]
    pg.on('console',lambda m:log.append(m.text)); pg.on('pageerror',lambda e:log.append('ERR '+str(e)))
    pg.goto(f'http://127.0.0.1:{srv.server_port}/t'); pg.wait_for_timeout(5000)
    def s(n): pg.wait_for_timeout(300); pg.screenshot(path=str(out/f'{n}.png'))
    ev=lambda j: pg.evaluate(j)
    try:
        for n,m,v in json.loads(sys.argv[4]):
            ev(f"()=>{{c._mode='{m}';c._go({json.dumps(v)},false);c._sync()}}"); pg.wait_for_timeout(1500); s(n)
        print('info',ev('()=>JSON.stringify(c._s.info)'))
    finally: print('\n'.join(log[-12:]))
    b.close()
