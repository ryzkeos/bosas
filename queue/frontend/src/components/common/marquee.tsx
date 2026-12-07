import { useLayoutEffect, useRef, useState } from 'react';
import './marquee.css';

interface MarqueeProps {
  children: string;
}

export function Marquee({ children }: MarqueeProps) {
  const outer_ref = useRef<HTMLSpanElement>(null);
  const inner_ref = useRef<HTMLSpanElement>(null);
  const [distance, set_distance] = useState(0);

  useLayoutEffect(() => {
    const measure = () => {
      const outer = outer_ref.current;
      const inner = inner_ref.current;
      if (!outer || !inner) return;
      const overflow = inner.offsetWidth - outer.clientWidth;
      set_distance(overflow > 1 ? overflow : 0);
    };
    measure();
    const observer = new ResizeObserver(measure);
    if (outer_ref.current) observer.observe(outer_ref.current);
    return () => observer.disconnect();
  }, [children]);

  return (
    <span ref={outer_ref} className="marquee" title={children} data-sliding={distance > 0 ? '' : undefined}>
      <span ref={inner_ref} className="marquee_inner" style={{ ['--marquee_distance' as string]: `${distance}px` }}>
        {children}
      </span>
    </span>
  );
}
