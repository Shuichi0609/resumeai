import { useLayoutEffect, useRef, useState } from 'react';

const A4_WIDTH = 794; // px at 96 dpi
const A4_HEIGHT = 1123;

/** Renders children on a true-size A4 sheet, scaled down to fit the panel width. */
export default function ScaledPaper({ children }) {
  const outerRef = useRef(null);
  const paperRef = useRef(null);
  const [scale, setScale] = useState(1);
  const [height, setHeight] = useState(A4_HEIGHT);

  useLayoutEffect(() => {
    const outer = outerRef.current;
    const paper = paperRef.current;
    if (!outer || !paper) return;
    const update = () => {
      setScale(Math.min(1, outer.clientWidth / A4_WIDTH));
      setHeight(Math.max(A4_HEIGHT, paper.offsetHeight));
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(outer);
    ro.observe(paper);
    return () => ro.disconnect();
  }, []);

  const pages = Math.ceil(height / A4_HEIGHT);

  return (
    <div ref={outerRef} className="paper-outer" style={{ height: height * scale }}>
      <div
        ref={paperRef}
        className="paper paper-a4"
        style={{ transform: `scale(${scale})`, minHeight: A4_HEIGHT }}
      >
        {children}
        {Array.from({ length: pages - 1 }, (_, i) => (
          <div key={i} className="page-break" style={{ top: A4_HEIGHT * (i + 1) }}>
            <span>Page {i + 2}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
