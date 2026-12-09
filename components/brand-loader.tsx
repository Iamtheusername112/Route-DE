"use client";

import Image from "next/image";

const route = "M8 30 C 40 30, 46 10, 80 12 S 124 30, 152 10";
const LOADER_MS = 2800;

export function holdBrandLoader(startedAt: number): Promise<void> {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const minimum = reduce ? 700 : LOADER_MS;
  const wait = Math.max(0, minimum - (Date.now() - startedAt));
  return new Promise((resolve) => {
    window.setTimeout(resolve, wait);
  });
}

export function BrandLoader({ label = "Loading RouteDE" }: { label?: string }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#FAFAF9]">
      <div role="status" aria-live="polite" className="flex flex-col items-center px-6">
        <Image
          src="/routede-logo.png"
          alt=""
          width={96}
          height={96}
          priority
          className="size-24 rounded-[1.35rem]"
        />
        <svg viewBox="0 0 160 40" className="mt-6 h-12 w-52" aria-hidden>
          <path d={route} className="routede-loader-track" />
          <path d={route} pathLength={1} className="routede-loader-route" />
          <circle r="5" fill="#059669" className="routede-loader-motion">
            <animateMotion
              dur="2.8s"
              repeatCount="indefinite"
              path={route}
              keyPoints="0;1;1"
              keyTimes="0;0.7;1"
              calcMode="spline"
              keySplines="0.45 0 0.2 1;0 0 1 1"
            />
          </circle>
          <circle cx="152" cy="10" r="5" fill="#059669" className="routede-loader-dot-end" />
        </svg>
        <p className="mt-3 text-sm font-medium text-stone-700">{label}</p>
      </div>
    </div>
  );
}
