import { memo, useEffect, useRef } from "react";
import { renderCore } from "../../../shader/src/vector/index.js";
import { dashboardCopy } from "../config/dashboardContent.js";
import "./JarvisShader.css";

// Only static geometry and the bundled theme enter this markup.
const vector = { __html: renderCore() };

export default memo(function JarvisShader() {
  const wrapper = useRef(null);

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      entry.target.classList.toggle("jarvis-shader--paused", !entry.isIntersecting);
    });
    observer.observe(wrapper.current);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={wrapper}
      className="jarvis-shader"
      role="img"
      aria-label={dashboardCopy.accessibility.animatedCore}
      dangerouslySetInnerHTML={vector}
    />
  );
});
