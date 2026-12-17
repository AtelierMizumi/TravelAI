import { useCallback, useEffect, useRef } from 'react';
import { useMotionVisibility, type MotionVisibility } from '@/hooks/use-motion-visibility.web';
import type { MotionEntryProps } from './motion-entry.types';

/** Readable SSR/no-JS endpoint. One-shot WAAPI reveal with offscreen/hidden pause and reduced-motion safety. */
export function MotionEntry({ children, kind = 'reveal', section }: MotionEntryProps) {
  const ref = useRef<HTMLDivElement>(null);
  const animRef = useRef<Animation | null>(null);
  const complete = useRef(false);
  const entered = useRef(false);
  const stopWatching = useRef<() => void>(() => {});

  const finish = useCallback(() => {
    complete.current = true;
    entered.current = true;
    if (animRef.current) {
      animRef.current.onfinish = null;
      animRef.current.cancel();
      animRef.current = null;
    }
    const node = ref.current;
    if (node) {
      node.style.opacity = '1';
      node.style.transform = 'none';
      node.dataset.motionState = 'complete';
    }
    stopWatching.current();
  }, []);

  const update = useCallback(
    (state: MotionVisibility, stop: () => void) => {
      stopWatching.current = stop;
      const node = ref.current;
      if (!node) return;
      let hashTarget: HTMLElement | null = null;
      try {
        if (location.hash) hashTarget = document.getElementById(decodeURIComponent(location.hash.slice(1)));
      } catch {
        /* Malformed fragments must not block content. */
      }
      if (
        complete.current ||
        kind === 'page' ||
        state.reduced ||
        !state.supported ||
        node.contains(document.activeElement) ||
        (hashTarget && node.contains(hashTarget))
      ) {
        finish();
        return;
      }

      if (!state.visible || !state.active) {
        if (entered.current) {
          animRef.current?.pause();
          node.dataset.motionState = 'paused';
        } else {
          node.style.opacity = '0';
          node.style.transform = 'translateY(10px)';
          node.dataset.motionState = 'waiting';
        }
        return;
      }

      if (entered.current) {
        animRef.current?.play();
        node.dataset.motionState = 'entering';
        return;
      }

      entered.current = true;
      node.dataset.motionState = 'entering';
      node.style.opacity = '';
      node.style.transform = '';
      const anim = node.animate(
        [
          { opacity: 0, transform: 'translateY(10px)' },
          { opacity: 1, transform: 'translateY(0px)' },
        ],
        {
          duration: 240,
          easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
          fill: 'forwards',
        },
      );
      animRef.current = anim;
      anim.onfinish = () => finish();
    },
    [kind, finish],
  );

  useMotionVisibility(ref, update);

  useEffect(() => {
    const node = ref.current;
    const onHash = () => {
      if (location.hash && node?.querySelector(':target')) finish();
    };
    node?.addEventListener('focusin', finish);
    node?.addEventListener('pointerdown', finish);
    window.addEventListener('hashchange', onHash);
    return () => {
      node?.removeEventListener('focusin', finish);
      node?.removeEventListener('pointerdown', finish);
      window.removeEventListener('hashchange', onHash);
      if (animRef.current) {
        animRef.current.onfinish = null;
        animRef.current.cancel();
        animRef.current = null;
      }
    };
  }, [finish]);

  return (
    <div
      ref={ref}
      data-motion-kind={kind}
      data-motion-section={section}
      data-motion-state="ready"
      style={kind === 'page' ? { display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 } : undefined}
    >
      {children}
    </div>
  );
}
