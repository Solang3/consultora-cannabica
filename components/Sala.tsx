"use client";

import { useEffect } from "react";

/** Fondo 3D. Three.js se descarga después de mostrar el texto; si falla, queda la ilustración fija. */
export function Sala() {
  useEffect(() => {
    let vivo = true;
    let limpiar = () => {};
    import("@/lib/sala")
      .then(({ initSala }) => {
        if (vivo) limpiar = initSala();
      })
      .catch(() => document.documentElement.classList.add("nogl"));
    return () => {
      vivo = false;
      limpiar();
    };
  }, []);

  return <canvas id="sala" aria-hidden="true" />;
}
