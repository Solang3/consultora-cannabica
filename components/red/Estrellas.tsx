import { formatoNota } from "@/lib/red";

/** Barra de 5 estrellas rellena según la nota. */
export function Estrellas({ nota, cantidad }: { nota: number | null; cantidad?: number }) {
  const pct = nota ? (nota / 5) * 100 : 0;
  const texto = nota ? `${formatoNota(nota)} de 5` : "Sin reseñas";
  return (
    <span className="estrellas" aria-label={cantidad !== undefined ? `${texto}, ${cantidad} reseñas` : texto}>
      <span className="e-base" aria-hidden="true">
        ★★★★★
        <span className="e-on" style={{ width: `${pct}%` }}>
          ★★★★★
        </span>
      </span>
      <b aria-hidden="true">{formatoNota(nota)}</b>
      {cantidad !== undefined && <span aria-hidden="true">({cantidad})</span>}
    </span>
  );
}
