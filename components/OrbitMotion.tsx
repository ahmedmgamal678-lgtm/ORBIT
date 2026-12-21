"use client";

import { useEffect } from "react";

export function OrbitMotion() {
  useEffect(() => {
    const root = document.documentElement;
    const finePointer = window.matchMedia("(pointer: fine)").matches;
    let frame = 0;
    let pointerX = window.innerWidth / 2;
    let pointerY = window.innerHeight / 2;
    let targetX = pointerX;
    let targetY = pointerY;
    let lastScroll = window.scrollY;
    let scrollVelocity = 0;
    let kineticTargets: HTMLElement[] = [];

    const onPointerMove = (event: PointerEvent) => {
      if (!finePointer) return;
      targetX = event.clientX;
      targetY = event.clientY;
      const target = event.target instanceof Element
        ? event.target.closest<HTMLElement>(".glass, article, button, a, summary, input, textarea, select, nav, header")
        : null;
      if (target) {
        const rect = target.getBoundingClientRect();
        const x = (event.clientX - rect.left) / Math.max(rect.width, 1);
        const y = (event.clientY - rect.top) / Math.max(rect.height, 1);
        target.style.setProperty("--mouse-x", `${(x * 100).toFixed(1)}%`);
        target.style.setProperty("--mouse-y", `${(y * 100).toFixed(1)}%`);
        target.style.setProperty("--tilt-x", `${((.5 - y) * 13).toFixed(2)}deg`);
        target.style.setProperty("--tilt-y", `${((x - .5) * 15).toFixed(2)}deg`);
      }
    };

    const onScroll = () => {
      scrollVelocity = Math.max(-36, Math.min(36, window.scrollY - lastScroll));
      lastScroll = window.scrollY;
      schedule();
    };

    const update = () => {
      frame = 0;
      pointerX += (targetX - pointerX) * .16;
      pointerY += (targetY - pointerY) * .16;
      root.style.setProperty("--pointer-x", `${pointerX}px`);
      root.style.setProperty("--pointer-y", `${pointerY}px`);
      root.style.setProperty("--scroll-progress", String(
        window.scrollY / Math.max(1, document.documentElement.scrollHeight - window.innerHeight)
      ));
      root.style.setProperty("--scroll-velocity", `${scrollVelocity}px`);
      scrollVelocity *= .82;

      document.querySelectorAll<HTMLElement>("main > section, main > div[data-motion-section]").forEach((section) => {
        const rect = section.getBoundingClientRect();
        const center = rect.top + rect.height / 2;
        const distance = (center - window.innerHeight / 2) / Math.max(window.innerHeight, 1);
        const progress = Math.max(-1, Math.min(1, distance));
        section.style.setProperty("--section-progress", progress.toFixed(3));
        section.style.setProperty("--section-depth", `${Math.abs(progress) * 34}px`);
        section.style.setProperty("--section-shift", `${-progress * 28}px`);
        section.style.setProperty("--section-x", `${-progress * 26}px`);
        section.style.setProperty("--section-y", `${progress * 34}px`);
      });

      // Drive strong, continuous parallax on every meaningful content layer on every route.
      kineticTargets = Array.from(document.querySelectorAll<HTMLElement>(
        "main section, main article, main .glass, main li, main h1, main h2, main .orbit-scroll-scene, main .orbit-cinema-visual"
      ));
      kineticTargets.forEach((element, index) => {
        const rect = element.getBoundingClientRect();
        if (rect.bottom < -window.innerHeight * .35 || rect.top > window.innerHeight * 1.35) return;
        const center = rect.top + rect.height * .5;
        const travel = (window.innerHeight * .5 - center) / Math.max(window.innerHeight, 1);
        const clamped = Math.max(-1.15, Math.min(1.15, travel));
        const intensity = element.matches("section") ? 82 : element.matches("article, .glass, li") ? 64 : 42;
        const y = clamped * intensity;
        const scale = 1 + Math.max(0, 1 - Math.abs(clamped)) * (element.matches("section") ? .035 : .055);
        const rotate = clamped * (element.matches("article, .glass") ? -2.4 : 1.1);
        element.style.translate = `0px ${y.toFixed(1)}px`;
        element.style.scale = scale.toFixed(3);
        element.style.rotate = `0 0 ${rotate.toFixed(2)}deg`;
        element.style.setProperty("--kinetic-progress", clamped.toFixed(3));
        element.style.setProperty("--kinetic-index", String(index % 7));
      });

      if (Math.abs(targetX - pointerX) > .3 || Math.abs(targetY - pointerY) > .3 || Math.abs(scrollVelocity) > .3) {
        schedule();
      }
    };

    function schedule() {
      if (!frame) frame = window.requestAnimationFrame(update);
    }

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", schedule, { passive: true });
    document.documentElement.classList.add("orbit-motion-ready");
    schedule();

    return () => {
      document.documentElement.classList.remove("orbit-motion-ready");
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", schedule);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  return <div className="orbit-pointer-aura" aria-hidden="true" />;
}
