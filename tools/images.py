"""Renders all pictures of README and website from the invented example home (Chrome, Playwright, Pillow)."""
import functools, http.server, io, json, pathlib, threading
from PIL import Image, ImageDraw
from playwright.sync_api import sync_playwright
root = pathlib.Path(__file__).resolve().parent.parent; out = root / "docs/images"
H = type("H", (http.server.SimpleHTTPRequestHandler,), {"log_message": lambda *a: None})
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(H, directory=str(root / "docs"))); threading.Thread(target=srv.serve_forever, daemon=True).start()
page = f"http://127.0.0.1:{srv.server_port}/"
with sync_playwright() as p:
    b = p.chromium.launch(channel="chrome", args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"])
    def card(w, h, mode, scale=2):
        pg = b.new_page(viewport={"width": w, "height": h}, device_scale_factor=scale); pg.route("**/shot.html", lambda r: r.fulfill(content_type="text/html", body="<!doctype html><meta charset=utf-8><style>body{margin:0;font-family:Roboto,system-ui,sans-serif;--ha-card-border-radius:0px}#a{height:100vh}</style><div id=a></div><script type=module>import {mount} from './assets/demo.js';window.c=mount(a,{mode:'%s'})</script>" % mode))
        pg.goto(page + "shot.html"); pg.wait_for_function("()=>window.c&&c._s", timeout=30000); pg.wait_for_timeout(900); return pg
    def grab(pg): return Image.open(io.BytesIO(pg.screenshot())).convert("RGB")
    def go(pg, v, wait=700): pg.evaluate(f"()=>c._go({json.dumps(v)},false)"); pg.wait_for_timeout(wait)
    pg = card(1200, 640, "evening"); grab(pg).resize((1800, 960), 1).save(out / "hero.png", optimize=True); pg.close()
    d, n = (grab(card(1200, 900, m, 1)) for m in ("day", "night"))
    mask = Image.new("L", d.size, 0); ImageDraw.Draw(mask).polygon([(690, 0), (1200, 0), (1200, 900), (510, 900)], fill=255); d.paste(n, (0, 0), mask); d.save(out / "day-night.png", optimize=True)
    ims = []
    for m, v in [("day", {"mode": "room", "room": "living"}), ("evening", {"mode": "room", "room": "bed"}), ("night", {"mode": "room", "room": "kitchen"})]: pg = card(393, 720, m); go(pg, v); ims.append(grab(pg)); pg.close()
    o = Image.new("RGB", (786 * 3, 1440)); [o.paste(i, (786 * k, 0)) for k, i in enumerate(ims)]; o.resize((1572, 960), 1).save(out / "rooms.png", optimize=True)
    # plan -> 3D
    fl = json.loads((root / "examples/demo-house.json").read_text())["floors"][0]; im = Image.new("RGB", (1200, 900), "#f4ebdd"); dr = ImageDraw.Draw(im); S = 56; P = lambda q: (48 + q[0] * S, 645 - q[1] * S)
    for w in fl["walls"]:
        (ax, ay), (bx, by) = w["a"], w["b"]; L = ((bx - ax) ** 2 + (by - ay) ** 2) ** .5; at = lambda t: P((ax + (bx - ax) * t / L, ay + (by - ay) * t / L)); dr.line([at(0), at(L)], fill="#4a3d31", width=round(w["t"] * S))
        for q in w.get("o", []): dr.line([at(q["x"] - q["w"] / 2), at(q["x"] + q["w"] / 2)], fill="#8fb7cc" if q["k"] == "win" else "#f4ebdd", width=round(w["t"] * S) + 1)
    for i in fl["items"]:
        w, h = (i["s"][0], i["s"][1]) if i.get("rot", 0) % 180 == 0 else (i["s"][1], i["s"][0]); x, y = i["at"]; dr.rectangle([P((x - w / 2, y + h / 2)), P((x + w / 2, y - h / 2))], outline="#b08a63", width=2)
    pg = card(600, 900, "day", 1); g = grab(pg); pg.close(); im.paste(g, (600, 0)); ImageDraw.Draw(im).line([(600, 0), (600, 900)], fill="#d8c5aa", width=2); im.save(out / "plan-to-3d.png", optimize=True)
    # short animation: open a room, turn it, switch a lamp, go back
    pg = card(480, 600, "evening", 1); fr = []; f = lambda ms: fr.append((grab(pg), ms)); f(1100)
    cam = "()=>c._s"; pg.evaluate("()=>c._go({mode:'room',room:'living'},false)"); pg.wait_for_timeout(600); f(700)
    for k in range(14): pg.evaluate("()=>c._s.rotate(%d,0)" % (-7 if k < 7 else 7)); pg.wait_for_timeout(220); f(90)
    f(400); pg.locator(".dv", has_text="Floor lamp").click(); pg.wait_for_timeout(500); f(900); pg.locator(".dv", has_text="Floor lamp").click(); pg.wait_for_timeout(500); f(900)
    for m in ("night", "day"): pg.evaluate(f"()=>{{c._mode='{m}';c._go({{mode:'floor'}},false);c._sync()}}"); pg.wait_for_timeout(700); f(1100)
    q = [i.quantize(255, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.FLOYDSTEINBERG) for i, _ in fr]; q[0].save(out / "demo.gif", save_all=True, append_images=q[1:], duration=[m for _, m in fr], loop=0, optimize=True)
    # website itself
    err = []
    for w, h, l in [(1280, 900, "en-US"), (393, 800, "de-DE")]:
        cx = b.new_context(viewport={"width": w, "height": h}, locale=l); pg = cx.new_page(); pg.on("pageerror", lambda e: err.append(str(e))); pg.goto(page); pg.wait_for_timeout(3500)
        print(w, "overflow:", pg.evaluate("()=>document.documentElement.scrollWidth>innerWidth")); pg.screenshot(path=f"/tmp/site-{w}.png", full_page=True)
    print("errors", err); b.close()
