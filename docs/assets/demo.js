// A tiny stand-in for Home Assistant: invented devices that react to taps.
import { icons, house, states } from "./demo-data.js";
import "./raum3d-card.js";
customElements.define("ha-icon", class extends HTMLElement {
  static observedAttributes = ["icon"];
  connectedCallback() { this.r(); } attributeChangedCallback() { this.r(); }
  r() { this.style.cssText = "display:inline-grid;width:var(--mdc-icon-size,24px);height:var(--mdc-icon-size,24px)"; this.innerHTML = `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="${icons[(this.getAttribute("icon") || "").replace("mdi:", "")] ?? ""}"/></svg>`; }
});
const DE = { "Living room": "Wohnzimmer", Bedroom: "Schlafzimmer", Kitchen: "Küche", Bath: "Bad", Hall: "Flur", Flat: "Wohnung", "Floor lamp": "Stehlampe", "Shelf lamp": "Regallampe", Radiator: "Heizung", Blind: "Jalousie", TV: "Fernseher", Bedside: "Nachttischlampe", "Dining lamp": "Esstischlampe", "Front door": "Haustür", "Leak sensor": "Wassersensor", on: "An", off: "Aus", open: "Offen", closed: "Geschlossen", heat: "Heizen" };
const EN = { on: "On", off: "Off", open: "Open", closed: "Closed", heat: "Heating" };
export function mount(el, { lang = "en", mode = "evening" } = {}) {
  let S = structuredClone(states);
  const tr = (s) => (lang === "de" ? DE[s] : EN[s]) ?? s, set = (id, f) => { const s = structuredClone(S[id]); f(s); S = { ...S, [id]: s }; push(); };
  const h = structuredClone(house); h.floors.forEach((f) => { f.name = tr(f.name); f.short = tr(f.short); f.rooms.forEach((r) => (r.name = tr(r.name))); });
  for (const s of Object.values(S)) s.attributes.friendly_name = tr(s.attributes.friendly_name);
  const hass = () => ({ states: S, language: lang, formatEntityState: (s) => tr(s.state), callService: (_d, _s, { entity_id }) => set(entity_id, (s) => (s.state = s.state === "on" ? "off" : "on")) });
  const card = document.createElement("raum3d-card"); card.setConfig({ house: h, mode, height: "100%" });
  const push = () => (card.hass = hass()); push();
  card.addEventListener("hass-more-info", (e) => { // blinds, door and leak sensor react too, so that visitors can see them move
    const id = e.detail.entityId;
    if (id.startsWith("cover.")) set(id, (s) => { const p = s.attributes.current_position; s.attributes.current_position = p > 60 ? 0 : p > 0 ? 100 : 55; s.state = s.attributes.current_position ? "open" : "closed"; });
    else if (id.startsWith("binary_sensor.") || id.startsWith("media_player.")) set(id, (s) => (s.state = s.state === "on" ? "off" : "on"));
  });
  el.replaceChildren(card); return card;
}
