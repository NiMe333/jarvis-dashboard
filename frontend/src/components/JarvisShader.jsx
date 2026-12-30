import { memo, useEffect, useRef } from "react";
import { renderCore, theme } from "../../../shader/src/vector/index.js";
import { dashboardCopy } from "../config/dashboardContent.js";
import "./JarvisShader.css";

export default memo(function JarvisShader() {
  const wrapper = useRef(null);
  useEffect(() => {
    const container = wrapper.current;
    let active = true;
    let view;
    function fallback() {
      if (active) container.innerHTML = renderCore(theme);
    }
    import("../../../shader/src/model/view.js").then(({ mountReactor }) => {
      if (!active) return;
      view = mountReactor(container,theme);
      if (!view) fallback();
    }).catch(fallback);

    return () => {
      active = false;
      view?.dispose();
    };
  }, []);

  return (
    <div
      ref={wrapper}
      className="jarvis-shader"
      role="img"
      aria-label={dashboardCopy.accessibility.animatedCore}
    />
  );
});
