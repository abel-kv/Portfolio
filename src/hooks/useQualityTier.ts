import { useEffect, useState } from "react";

export type QualityTier = "high" | "medium" | "low";

export interface QualityConfig {
  tier: QualityTier;
  dpr: number;
  treeCount: number;
  bushCount: number;
  grassCount: number;
  rainCount: number;
  bloom: boolean;
  volumetrics: boolean;
  mirrorReflection: boolean;
  shadowMapSize: number;
}

function detectInitialTier(): QualityTier {
  if (typeof window === "undefined") return "medium";
  const w = window.innerWidth;
  const isMobile = w < 768 || /Mobi|Android|iPhone/i.test(navigator.userAgent);
  const cores = navigator.hardwareConcurrency ?? 4;
  const mem = (navigator as { deviceMemory?: number }).deviceMemory ?? 4;
  if (isMobile || cores <= 2 || mem <= 2) return "low";
  if (cores >= 8 && mem >= 8) return "high";
  return "medium";
}

function configFor(tier: QualityTier): QualityConfig {
  switch (tier) {
    case "high":
      return {
        tier,
        dpr: Math.min(window.devicePixelRatio, 2),
        treeCount: 700,
        bushCount: 1500,
        grassCount: 5000,
        rainCount: 1800,
        bloom: true,
        volumetrics: true,
        mirrorReflection: true,
        shadowMapSize: 1024,
      };
    case "medium":
      return {
        tier,
        dpr: Math.min(window.devicePixelRatio, 1.5),
        treeCount: 380,
        bushCount: 800,
        grassCount: 2200,
        rainCount: 1100,
        bloom: true,
        volumetrics: true,
        mirrorReflection: true,
        shadowMapSize: 512,
      };
    case "low":
    default:
      return {
        tier,
        dpr: 1,
        treeCount: 160,
        bushCount: 300,
        grassCount: 900,
        rainCount: 500,
        bloom: false,
        volumetrics: false,
        mirrorReflection: false,
        shadowMapSize: 512,
      };
  }
}

export function useQualityTier(): QualityConfig {
  const [tier, setTier] = useState<QualityTier>(() => detectInitialTier());

  useEffect(() => {
    let frames = 0;
    let slow = 0;
    let last = performance.now();
    let id = 0;
    const tick = (now: number) => {
      const dt = now - last;
      last = now;
      id = requestAnimationFrame(tick);
      // A background tab only gets the odd frame; that says nothing about the GPU.
      if (dt > 200) return;
      frames++;
      if (dt > 24) slow++;
      if (frames >= 180) {
        if (slow / frames > 0.35 && tier !== "low") {
          setTier(tier === "high" ? "medium" : "low");
        }
        frames = 0;
        slow = 0;
      }
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [tier]);

  return configFor(tier);
}
