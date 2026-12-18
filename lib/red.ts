/** La Red: tipos, textos y reglas del pool de profesionales. Los datos viven en Supabase. */

export const especialidades = [
  "Agronomía",
  "Dirección de cultivo",
  "Armado de salas",
  "Legal",
  "Extracciones",
  "Laboratorio",
] as const;

export type Perfil = {
  id: string;
  slug: string;
  tipo: "cliente" | "profesional";
  nombre: string;
  rol: string | null;
  zona: string | null;
  bio: string | null;
  especialidades: string[];
  anios: number | null;
  enlace: string | null;
  disponible: boolean;
  verificado: boolean;
};

export type Experiencia = { id?: string; titulo: string; lugar: string | null; periodo: string | null };

export type Reputacion = {
  cantidad: number;
  nota: number | null;
  calidad: number | null;
  plazos: number | null;
  comunicacion: number | null;
  proyectos: number;
};

export type Proyecto = {
  id: string;
  cliente_id: string;
  profesional_id: string | null;
  titulo: string;
  descripcion: string;
  busca: string[];
  zona: string | null;
  escala: string | null;
  plazo: string | null;
  presupuesto: string | null;
  estado: "abierto" | "en_curso" | "cerrado" | "cancelado";
  creado: string;
};

export type Resena = {
  id: string;
  proyecto_id: string;
  autor_id: string;
  destinatario_id: string;
  calidad: number;
  plazos: number;
  comunicacion: number;
  texto: string;
  respuesta: string | null;
  creado: string;
};

export const estados: Record<Proyecto["estado"], string> = {
  abierto: "Abierto",
  en_curso: "En curso",
  cerrado: "Cerrado",
  cancelado: "Cancelado",
};

export const formatoNota = (n: number | null | undefined) => (n ? n.toFixed(1).replace(".", ",") : "–");

/** Destacado: verificado, 5 o más proyectos cerrados y nota 4,7 o más. */
export const esDestacado = (p: Perfil, r?: Reputacion | null) =>
  p.verificado && !!r && r.proyectos >= 5 && (r.nota ?? 0) >= 4.7;

export const fecha = (iso: string) =>
  new Date(iso).toLocaleDateString("es-AR", { day: "numeric", month: "short", year: "numeric" });

/** Slug a partir del nombre: «Lucía Ferreyra» → «lucia-ferreyra». */
export const aSlug = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 50);

export const reglas = [
  { titulo: "Solo califica quien contrató", texto: "Cada reseña sale de un proyecto cerrado dentro de la red. No hay reseñas sueltas." },
  { titulo: "A ciegas", texto: "Cliente y profesional se califican sin ver la nota del otro. Se publican juntas, o a los 14 días." },
  { titulo: "Tres notas, no una", texto: "Calidad del trabajo, cumplimiento de plazos y comunicación, de 1 a 5." },
  { titulo: "Derecho a respuesta", texto: "El profesional puede responder cada reseña una vez, en público." },
  { titulo: "Verificados por 12/12", texto: "Chequeamos títulos, matrículas y antecedentes antes de dar la marca de verificado." },
];
