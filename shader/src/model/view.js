import { OrthographicCamera, Scene, WebGLRenderer } from "three";
import { createReactor, levels } from "./reactor.js";
import { disposeModel, pose } from "./mesh.js";

export function renderSize(resolution, size, ratio, limit) {
  return Math.min(resolution || Math.round(size * ratio),limit);
}

export function mountReactor(container, initial, interactive = false, selection = levels) {
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("webgl2", { alpha:true, antialias:true, depth:false, powerPreference:"high-performance" });
  if (!context) return null;
  const renderer = new WebGLRenderer({ canvas, context, alpha:true, depth:false, antialias:true });
  const limit = Math.min(context.getParameter(context.MAX_RENDERBUFFER_SIZE),
    ...context.getParameter(context.MAX_VIEWPORT_DIMS), renderer.capabilities.maxTextureSize);
  const scene = new Scene();
  const camera = new OrthographicCamera(-500,500,500,-500,1,2500);
  camera.position.z = 1200;
  let settings = initial;
  function frameSelection(selected) {
    const extent = Math.max(...selected.map(level => level.extent));
    const tracks = selected.includes(levels[1]) ? 200 * (settings.innerScale ?? .75) : 0;
    camera.zoom = 500 / Math.max(extent, tracks);
    camera.updateProjectionMatrix();
  }
  frameSelection(selection);
  function buildModel() {
    const pixels = settings.resolution || 0;
    return createReactor(settings, selection, Math.min(pixels,limit) * camera.zoom / 1000);
  }
  let model = buildModel();
  scene.add(model);
  container.replaceChildren(canvas);
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  let visible = true, elapsed = 0, last = 0, frame = 0;
  let pitch = 0, yaw = 0, dragAngle = 0;
  const canDraw = () => visible && !document.hidden && !context.isContextLost();

  function draw() {
    if (!canDraw()) return;
    model.rotation.set(pitch,yaw,0,"YXZ");
    pose(model,elapsed,dragAngle);
    renderer.render(scene,camera);
  }
  function tick(now) {
    frame = 0;
    if (!canDraw()) return;
    if (!last || now-last >= 1000/60 - .5) {
      if (last) elapsed += (now-last)*settings.speed/1000;
      last = now;
      draw();
    }
    frame = requestAnimationFrame(tick);
  }
  function sync() {
    cancelAnimationFrame(frame);
    frame = last = 0;
    draw();
    if (canDraw() && settings.speed && !motion.matches) frame = requestAnimationFrame(tick);
  }
  function resize() {
    const size = Math.min(container.clientWidth,container.clientHeight);
    const pixels = renderSize(settings.resolution,size,devicePixelRatio,limit);
    if (pixels && (canvas.width !== pixels || canvas.height !== pixels)) renderer.setSize(pixels,pixels,false);
  }
  resize();
  const resizeObserver = new ResizeObserver(() => { resize(); draw(); });
  const intersection = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  });
  const events = new AbortController();
  const options = {signal:events.signal};
  document.addEventListener("visibilitychange",sync,options);
  motion.addEventListener("change",sync,options);
  canvas.addEventListener("webglcontextrestored",sync,options);
  if (interactive) {
    let arcsOnly = false, lastX, lastY;
    canvas.addEventListener("pointerdown",e => {
      if (!e.isPrimary) return;
      const rect = canvas.getBoundingClientRect();
      const x = (e.clientX-rect.left)/rect.width - .5;
      const y = (e.clientY-rect.top)/rect.height - .5;
      const radius = Math.hypot(x,y) * 1000 / camera.zoom / (settings.innerScale ?? .75);
      // Lock the gesture at pointer-down so crossing the rim cannot switch modes.
      arcsOnly = selection.includes(levels[1]) && (e.shiftKey || (radius > 129 && radius < 198));
      lastX = e.clientX;
      lastY = e.clientY;
      canvas.setPointerCapture(e.pointerId);
    },options);
    canvas.addEventListener("pointermove",e => {
      if (!canvas.hasPointerCapture(e.pointerId)) return;
      const dx = e.clientX - lastX, dy = e.clientY - lastY;
      if (arcsOnly) {
        const rect = canvas.getBoundingClientRect();
        const x = lastX - rect.left - rect.width/2;
        const y = lastY - rect.top - rect.height/2;
        const r2 = x*x + y*y;
        dragAngle += r2 > 100 ? Math.atan2(y*dx - x*dy, r2 + x*dx + y*dy) : dx*.009;
      } else {
        yaw += dx*.009;
        pitch = Math.max(-1.5,Math.min(1.5,pitch+dy*.009));
      }
      lastX = e.clientX;
      lastY = e.clientY;
      draw();
    },options);
  }
  resizeObserver.observe(container);
  intersection.observe(container);
  sync();
  return {
    snapshot() {
      draw();
      return new Promise(resolve => canvas.toBlob(resolve,"image/png"));
    },
    colors(layer) { return model.userData.palette[layer]; },
    sync,
    front() { pitch = 0; yaw = 0; dragAngle = 0; draw(); },
    update(next, selected = levels) {
      settings = next;
      selection = selected;
      frameSelection(selected);
      const replacement = buildModel();
      scene.remove(model);
      disposeModel(model);
      model = replacement;
      scene.add(model);
      resize();
      sync();
    },
    dispose() {
      cancelAnimationFrame(frame);
      events.abort();
      resizeObserver.disconnect();
      intersection.disconnect();
      disposeModel(model);
      renderer.dispose();
      canvas.remove();
    },
  };
}
