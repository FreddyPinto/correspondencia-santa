import type { CSSProperties } from "react";

interface Copo {
  id: number;
  left: string;
  size: number;
  duration: string;
  delay: string;
  opacity: number;
  drift: string;
  soloDesktop: boolean;
}

const COPOS: Copo[] = [
  { id: 1, left: "4%", size: 5, duration: "13s", delay: "-2s", opacity: 0.65, drift: "16px", soloDesktop: false },
  { id: 2, left: "9%", size: 4, duration: "17s", delay: "-11s", opacity: 0.5, drift: "-14px", soloDesktop: true },
  { id: 3, left: "14%", size: 7, duration: "15s", delay: "-6s", opacity: 0.72, drift: "20px", soloDesktop: false },
  { id: 4, left: "19%", size: 4, duration: "19s", delay: "-15s", opacity: 0.45, drift: "-18px", soloDesktop: true },
  { id: 5, left: "24%", size: 6, duration: "12s", delay: "-4s", opacity: 0.68, drift: "12px", soloDesktop: false },
  { id: 6, left: "29%", size: 5, duration: "16s", delay: "-9s", opacity: 0.55, drift: "-16px", soloDesktop: true },
  { id: 7, left: "35%", size: 7, duration: "14s", delay: "-13s", opacity: 0.75, drift: "18px", soloDesktop: false },
  { id: 8, left: "40%", size: 4, duration: "20s", delay: "-7s", opacity: 0.48, drift: "-12px", soloDesktop: true },
  { id: 9, left: "45%", size: 5, duration: "13s", delay: "-10s", opacity: 0.62, drift: "14px", soloDesktop: false },
  { id: 10, left: "51%", size: 6, duration: "18s", delay: "-3s", opacity: 0.6, drift: "-20px", soloDesktop: true },
  { id: 11, left: "56%", size: 5, duration: "15s", delay: "-14s", opacity: 0.7, drift: "16px", soloDesktop: false },
  { id: 12, left: "61%", size: 4, duration: "16s", delay: "-5s", opacity: 0.5, drift: "-14px", soloDesktop: true },
  { id: 13, left: "67%", size: 7, duration: "13s", delay: "-8s", opacity: 0.75, drift: "22px", soloDesktop: false },
  { id: 14, left: "72%", size: 4, duration: "19s", delay: "-17s", opacity: 0.46, drift: "-16px", soloDesktop: true },
  { id: 15, left: "77%", size: 6, duration: "14s", delay: "-1s", opacity: 0.68, drift: "15px", soloDesktop: false },
  { id: 16, left: "82%", size: 5, duration: "17s", delay: "-12s", opacity: 0.54, drift: "-18px", soloDesktop: true },
  { id: 17, left: "87%", size: 6, duration: "12s", delay: "-6s", opacity: 0.72, drift: "12px", soloDesktop: false },
  { id: 18, left: "92%", size: 4, duration: "18s", delay: "-16s", opacity: 0.5, drift: "-14px", soloDesktop: true },
  { id: 19, left: "96%", size: 5, duration: "15s", delay: "-9s", opacity: 0.65, drift: "16px", soloDesktop: false },
  { id: 20, left: "32%", size: 5, duration: "16s", delay: "-2s", opacity: 0.58, drift: "-12px", soloDesktop: true },
  { id: 21, left: "58%", size: 6, duration: "14s", delay: "-11s", opacity: 0.64, drift: "18px", soloDesktop: false },
  { id: 22, left: "80%", size: 5, duration: "18s", delay: "-4s", opacity: 0.52, drift: "-15px", soloDesktop: true },
];

type EstiloCopo = CSSProperties & {
  "--copo-duracion": string;
  "--copo-retraso": string;
  "--copo-deriva": string;
};

/**
 * Capa decorativa de nieve cayendo en el fondo.
 * Usa únicamente transformaciones CSS en GPU y reduce la cantidad de copos en móvil.
 */
export function NieveFondo() {
  return (
    <div
      aria-hidden="true"
      className="nieve-fondo pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      {COPOS.map((copo) => {
        const estilo: EstiloCopo = {
          left: copo.left,
          width: `${copo.size}px`,
          height: `${copo.size}px`,
          opacity: copo.opacity,
          "--copo-duracion": copo.duration,
          "--copo-retraso": copo.delay,
          "--copo-deriva": copo.drift,
        };

        return (
          <span
            key={copo.id}
            className={`copo-nieve${copo.soloDesktop ? " hidden sm:block" : ""}`}
            style={estilo}
          />
        );
      })}
    </div>
  );
}
