// Classifica un gest de dos dits. Leaflet aplica el zoom i Track Map aplica el gir.
const TURN_DEG = 12;
const TURN_DURING_ZOOM_DEG = 20;
const MIN_SPAN = 30;  // amb els dits molt junts, pocs píxels poden semblar un gran gir
const RAD = Math.PI / 180;

function measure([a, b]) {
  // El navegador pot invertir l'ordre dels dos tocs entre fotogrames.
  if (a.identifier > b.identifier) [a, b] = [b, a];
  const dx = b.clientX - a.clientX, dy = b.clientY - a.clientY;
  const span = Math.hypot(dx, dy);
  return {
    span: Math.max(1, span),
    angle: span >= MIN_SPAN ? Math.atan2(dy, dx) / RAD : null,
    x: a.clientX + dx / 2, y: a.clientY + dy / 2,
  };
}

export function beginGesture(touches) {
  const start = measure(touches);
  let lastAngle = start.angle, degrees = 0;
  let primary = null, zoom = false, turnGain = 0;

  return function move(touches) {
    const now = measure(touches);
    if (now.angle != null && lastAngle != null) {
      // Acumulem el gir més curt entre mostres, també quan passem de 180° a -180°.
      degrees += ((now.angle - lastAngle + 540) % 360) - 180;
    }
    lastAngle = now.angle;

    // El logaritme fa que doblar i reduir a la meitat tinguin el mateix pes.
    const scaleChange = Math.abs(Math.log(now.span / start.span));
    const rotation = Math.abs(degrees);
    if (!primary) {
      // Comparem el moviment radial amb l'angular, amb un lleuger avantatge per al zoom.
      if (scaleChange >= 0.05 && scaleChange >= 0.75 * rotation * RAD) primary = 'zoom';
      else if (rotation >= TURN_DEG) primary = 'turn';
      // Si només desplacem els dos dits, deixem que Leaflet mogui el mapa sense decidir encara.
      else if (rotation < 5 && Math.hypot(now.x - start.x, now.y - start.y) >= 10) zoom = true;
    }

    // Si primer girem, ignorem petites variacions de distància. Un gest clar activa tots dos.
    if (primary === 'zoom' || scaleChange >= 0.16) zoom = true;
    const threshold = primary === 'zoom' ? TURN_DURING_ZOOM_DEG : TURN_DEG;
    if (rotation > threshold) {
      // Comencem a zero sense saltar 12° o 20°. En un gir ampli recuperem l'angle real.
      // Mantenim la sensibilitat assolida per poder rectificar sense tornar a passar el llindar.
      turnGain = Math.max(turnGain, Math.min(1, 1.5 * (rotation - threshold) / rotation));
    }
    return { zoom, rotation: turnGain ? degrees * turnGain : null };
  };
}
