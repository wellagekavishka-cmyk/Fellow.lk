import { useEffect, useRef, useState, type ReactNode } from 'react';

interface MotionRevealProps {
  children: ReactNode;
  className?: string;
  delayMs?: number;
  variant?: 'fade-up' | 'fade-in';
}

export function MotionReveal({
  children,
  className = '',
  delayMs = 0,
  variant = 'fade-up',
}: MotionRevealProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(() => {
    if (typeof window === 'undefined') return true;
    return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  });

  useEffect(() => {
    if (visible) return;
    const node = ref.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setVisible(true);
            observer.disconnect();
            break;
          }
        }
      },
      { threshold: 0.08, rootMargin: '0px 0px -36px 0px' },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [visible]);

  const hiddenClass =
    variant === 'fade-up' ? 'opacity-0 translate-y-6' : 'opacity-0';

  return (
    <div
      ref={ref}
      style={delayMs > 0 ? { transitionDelay: `${delayMs}ms` } : undefined}
      className={`transition-[opacity,transform] duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none motion-reduce:opacity-100 motion-reduce:translate-y-0 ${
        visible ? 'opacity-100 translate-y-0' : hiddenClass
      } ${className}`}
    >
      {children}
    </div>
  );
}
