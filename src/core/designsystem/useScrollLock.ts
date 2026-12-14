import { useEffect } from 'react';

/**
 * Locks the page behind an open dialog and puts the scroll place back on close.
 * Uses a fixed body, because overflow: hidden alone does not stop scrolling on iOS Safari.
 * While locked, body[data-scroll-locked] is "true" so styles can react to it.
 */
export function useScrollLock(locked: boolean): void {
  useEffect(() => {
    if (!locked) return;
    const scrollY = window.scrollY;
    const body = document.body;
    const previous = {
      position: body.style.position,
      top: body.style.top,
      left: body.style.left,
      width: body.style.width,
    };
    // Pin the body where it is now, so the page keeps its width and place.
    const box = body.getBoundingClientRect();
    body.dataset.scrollLocked = 'true';
    body.style.position = 'fixed';
    body.style.top = `-${scrollY}px`;
    body.style.left = `${box.left}px`;
    body.style.width = `${box.width}px`;
    return () => {
      delete body.dataset.scrollLocked;
      // Turn off smooth scrolling while restoring, or the page animates from the top.
      const html = document.documentElement;
      const behavior = html.style.scrollBehavior;
      html.style.scrollBehavior = 'auto';
      body.style.position = previous.position;
      body.style.top = previous.top;
      body.style.left = previous.left;
      body.style.width = previous.width;
      window.scrollTo(0, scrollY);
      html.style.scrollBehavior = behavior;
    };
  }, [locked]);
}
