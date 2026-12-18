// spelcamera.js (v1, 18 dec 2026, Marcel) - mag de camera aan in dit stukje van het spel?
//
// In gewone woorden: bij een actiespel samen met een vriend (Sprongbot, Runner & Gunner) kijk je naar je poppetje,
// niet naar elkaar. Daarom staat de camera daar alleen in een level dat de bouwer "rustig samen lopen" maakte
// (📹 Camera in de builder; in het level staat dan camera: true). Het spel meldt dat met meldCamera(true/false);
// chat.html laat dan de webcamrondjes zien (en 📹 in het ☰-menu), of haalt ze weg en zet je camera uit.
//
//   const cam = maakCameraMelder()   ->   cam.zet(mag)  (alleen een bericht als het verandert)   cam.uit()
//   Het bericht: window-event 'fibro-spel-camera' met detail { mag }.

export function meldCamera(mag) {
  try { window.dispatchEvent(new CustomEvent('fibro-spel-camera', { detail: { mag: !!mag } })) } catch (e) {}
}
export function maakCameraMelder() {
  let laatst = null
  return {
    zet(mag) { mag = !!mag; if (mag === laatst) return; laatst = mag; meldCamera(mag) },
    uit() { this.zet(false) },
  }
}
