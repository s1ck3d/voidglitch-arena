Hinweis zur Index-Seite (25.12.2026): Umgebung/index.html laedt nicht mehr die
ES-Module glutwerk-assets.js / wueste-assets.js, sondern die klassischen Buendel
glutwerk-assets.bundle.js und wueste-assets.bundle.js (erzeugt von
build-assets.mjs). Grund: ES-Module werden unter file:/// per CORS blockiert.
Nach Aenderungen an Models/js/industrie oder Models/js/wueste:
  node Umgebung/assets/build-assets.mjs
