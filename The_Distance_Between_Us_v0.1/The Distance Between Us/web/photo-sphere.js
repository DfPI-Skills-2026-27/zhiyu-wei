export function mountPhotoSphere(container, items, {photo, label, select}) {
 const buttons = items.map((item, index) => {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'sphere-photo';
  button.innerHTML = photo(item);
  button.setAttribute('aria-label', label(item, index));
  button.title = label(item, index);
  button.onclick = event => {
   if (!event.detail || moved < 5) select(item);
  };
  return button;
 });
 container.replaceChildren(...buttons);
 const goldenAngle = Math.PI * (3 - Math.sqrt(5));
 const points = buttons.map((button, index) => {
  const y = 1 - 2 * (index + .5) / buttons.length;
  const radius = Math.sqrt(1 - y * y);
  const angle = index * goldenAngle;
  return {button, x: Math.cos(angle) * radius, y, z: Math.sin(angle) * radius};
 });
 let yaw = .35, pitch = .12, start, moved = 0;
 function draw() {
  const width = container.clientWidth, height = container.clientHeight;
  const radius = Math.min(width, height) * .37;
  const cosY = Math.cos(yaw), sinY = Math.sin(yaw);
  const cosP = Math.cos(pitch), sinP = Math.sin(pitch);
  for (const {button, x, y, z} of points) {
   const across = x * cosY - z * sinY;
   const depth = x * sinY + z * cosY;
   const down = y * cosP - depth * sinP;
   const front = y * sinP + depth * cosP;
   const perspective = 3.2 / (3.2 - front);
   button.style.transform = 'translate(-50%,-50%) translate(' +
    (across * radius * perspective) + 'px,' + (down * radius * perspective) +
    'px) scale(' + (.63 + (front + 1) * .28) + ')';
   button.style.zIndex = Math.round((front + 1) * 100);
   button.style.opacity = .28 + (front + 1) * .36;
   button.tabIndex = front >= 0 ? 0 : -1;
  }
 }
 container.onpointerdown = event => {
  if (!event.isPrimary || event.button !== 0) return;
  moved = 0;
  start = {x: event.clientX, y: event.clientY, yaw, pitch, id: event.pointerId};
 };
 container.onpointermove = event => {
  if (start?.id !== event.pointerId) return;
  const dx = event.clientX - start.x, dy = event.clientY - start.y;
  moved = Math.max(moved, Math.hypot(dx, dy));
  if (moved < 5) return;
  container.setPointerCapture(event.pointerId);
  yaw = start.yaw - dx * .012;
  pitch = start.pitch - dy * .012;
  draw();
 };
 container.onpointerup = container.onpointercancel = () => { start = null; };
 container.onkeydown = event => {
  const offsets = {ArrowLeft: [.25, 0], ArrowRight: [-.25, 0], ArrowUp: [0, .25], ArrowDown: [0, -.25]};
  if (!offsets[event.key]) return;
  event.preventDefault();
  yaw += offsets[event.key][0];
  pitch += offsets[event.key][1];
  draw();
 };
 draw();
}
