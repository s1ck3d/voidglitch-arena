/* Figuren-Registry: Jede Charakter-Datei registriert sich hier (klassisches Skript, funktioniert auch per file://). */
window.GC = window.GC || { chars: {}, order: [] };
GC.register = function (def) {
  if (!def || !def.id || typeof def.build !== 'function') return;
  GC.chars[def.id] = def;
  if (GC.order.indexOf(def.id) < 0) GC.order.push(def.id);
};
