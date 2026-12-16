"use client";

import type { PointerEvent } from "react";
import { extras, planes } from "@/lib/contenido";

function inclinar(e: PointerEvent<HTMLElement>) {
  if (e.pointerType !== "mouse" || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const el = e.currentTarget;
  const r = el.getBoundingClientRect();
  const x = (e.clientX - r.left) / r.width - 0.5;
  const y = (e.clientY - r.top) / r.height - 0.5;
  el.style.transform = `perspective(900px) rotateY(${x * 9}deg) rotateX(${-y * 7}deg)`;
}

export function Planes() {
  return (
    <section className="band" id="planes" data-s="7">
      <div className="in">
        <h2 className="k" data-kin="">
          Planes
        </h2>
        <p className="lead">Suscripción mensual con análisis incluidos. El armado de la sala se presupuesta aparte.</p>
        <div className="plans">
          {planes.map((p) => (
            <article
              key={p.nombre}
              className="plan"
              onPointerMove={inclinar}
              onPointerLeave={(e) => (e.currentTarget.style.transform = "")}
            >
              <h3>{p.nombre}</h3>
              <p>{p.para}</p>
              <p className="pr">
                {p.precio} <small>por mes</small>
              </p>
              <ul>
                {p.incluye.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
              <a className="b" href="#contacto" data-pick={`Plan ${p.nombre}`}>
                Elegir plan {p.nombre}
              </a>
            </article>
          ))}
        </div>
        <h3 className="ex-t">Extras</h3>
        <p className="lead">Se suman a cualquier plan o se contratan solos. Pago único.</p>
        <ul className="ex">
          {extras.map((x) => (
            <li key={x.nombre}>
              <span>{x.nombre}</span>
              <b>{x.precio}</b>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
