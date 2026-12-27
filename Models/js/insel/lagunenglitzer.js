import * as THREE from 'three';

// Lagunenglitzer: Sonnenreflex-Punkte knapp über dem Flachwasser. Das Modul
// liefert nur die Geometrie-Metadaten; die Points-Instanz baut das Level.
export function createLagunenglitzerPunkte(zahl, seed, bereich) {
  let s = seed >>> 0;
  const rand = () => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    return s / 4294967296;
  };
  const punkte = new Float32Array(zahl * 3);
  for (let i = 0; i < zahl; i++) {
    const winkel = rand() * Math.PI * 2;
    const abstand = Math.sqrt(rand()) * bereich.radius;
    punkte[i * 3] = bereich.x + Math.cos(winkel) * abstand;
    punkte[i * 3 + 1] = bereich.y + rand() * 0.12;
    punkte[i * 3 + 2] = bereich.z + Math.sin(winkel) * abstand;
  }
  return punkte;
}
