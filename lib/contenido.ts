/** Todo el texto editable del sitio. Los datos entre corchetes están pendientes. */

export const contacto = {
  /** Solo números, con código de país: 5491112345678. Vacío = no se muestra el formulario. */
  whatsapp: "5491137035708",
  /** Cómo se muestra el número en la página. */
  whatsappTexto: "+54 9 11 3703-5708",
  /** Sin @. Vacío = no se muestra. */
  instagram: "",
  /** Vacío = no se muestra. */
  zona: "",
};

/** Título de la portada. */
export const portada = { linea1: "Prendé", linea2: "tu sala" };

export const nosotros = {
  frase: "Una consultora. Todo el equipo que tu proyecto necesita.",
  texto:
    "Somos una consultora con una amplia red de profesionales calificados del cannabis. Entendemos tu proyecto, seleccionamos a los mejores para cada etapa y los conectamos en un solo equipo, con un solo interlocutor.",
  red: [
    { titulo: "Ingenieros agrónomos", texto: "Sustratos, nutrición, sanidad vegetal y diseño agronómico." },
    { titulo: "Abogados", texto: "REPROCANN, habilitaciones, asociaciones civiles y contratos." },
    { titulo: "Directores de cultivo", texto: "Planificación, procesos y gestión de la producción." },
    { titulo: "Extractores", texto: "Rosin, hash, aceites y extractos con solventes, en equipos cerrados." },
  ],
  pasos: [
    { titulo: "Entendemos tu proyecto", texto: "Escala, objetivos, presupuesto y marco legal, antes de proponer nada." },
    { titulo: "Armamos tu equipo", texto: "Elegimos de nuestra red a los profesionales que tu proyecto necesita, ni uno más." },
    { titulo: "Coordinamos y medimos", texto: "Seguimos cada etapa y decidimos con datos de cada ciclo." },
  ],
};


export type Capitulo = {
  id: string;
  titulo: string;
  /** Número de capítulo de la escena 3D (ver lib/sala.js). */
  escena: number;
  /** Cuánto avanza la escena a lo largo del capítulo. Por defecto, 1. */
  tramo?: number;
  nota?: string;
  boton?: { texto: string; elige: string };
  /** Largo del recorrido, en % del alto de la pantalla. */
  alto: number;
  servicios: { nombre: string; detalle: string }[];
};

export const capitulos: Capitulo[] = [
  {
    id: "salas",
    titulo: "Salas",
    escena: 1,
    alto: 420,
    servicios: [
      { nombre: "Diseño de sala", detalle: "Plano, distribución, iluminación, ventilación y carga eléctrica." },
      { nombre: "Armado e instalación", detalle: "Montamos carpas, cuartos y salas completas, listos para usar." },
      { nombre: "Mejora de salas existentes", detalle: "Medimos clima y luz, y te decimos qué corregir primero." },
      { nombre: "Riego y automatización", detalle: "Riego, control de clima y alarmas según tu espacio." },
    ],
  },
  {
    id: "cultivo",
    titulo: "Cultivo",
    escena: 2,
    alto: 420,
    servicios: [
      { nombre: "Planificación de ciclos", detalle: "Calendario por lote, desde el plantín hasta el curado." },
      { nombre: "Elección de genéticas", detalle: "Variedades según tu espacio, tu experiencia y lo que buscás." },
      { nombre: "Plan de riego y nutrición", detalle: "Qué dar, cuánto y cuándo, con control de pH y conductividad." },
      { nombre: "Control de plagas", detalle: "Prevención, monitoreo y manejo en cada etapa." },
    ],
  },
  {
    id: "laboratorio",
    titulo: "Laboratorio",
    escena: 3,
    alto: 380,
    nota: "Valenveras es un escáner de infrarrojo cercano que entra en la mano. Secamos y molemos una muestra de flor o de hoja, la escaneamos y el resultado sale en el celular en minutos, en tu sala. Es una medición orientativa: no reemplaza un certificado de laboratorio.",
    boton: { texto: "Pedir un análisis", elige: "Análisis de laboratorio" },
    servicios: [
      {
        nombre: "Potencia",
        detalle: "THC, THCA, CBD, CBDA y CBG, para saber qué tenés antes de curar o de repetir una genética.",
      },
      {
        nombre: "Terpenos",
        detalle: "Terpeno dominante, como mirceno, limoneno, cariofileno o linalool: el perfil de aroma de cada lote.",
      },
      {
        nombre: "Nutrientes de la hoja",
        detalle: "Nitrógeno, fósforo, potasio, calcio, magnesio, hierro, manganeso y zinc, para corregir la nutrición a tiempo.",
      },
      {
        nombre: "Secado y curado",
        detalle: "Materia seca y actividad de agua, para saber cuándo frascar y evitar hongos.",
      },
    ],
  },
  {
    id: "postcosecha",
    titulo: "Post cosecha",
    escena: 4,
    tramo: 0.5,
    alto: 420,
    servicios: [
      { nombre: "Manicura", detalle: "Manicurado a mano o a máquina, en húmedo o en seco." },
      { nombre: "Secado y curado", detalle: "Temperatura, humedad y actividad de agua controladas hasta el frasco." },
      { nombre: "Extracciones sin solventes", detalle: "Rosin, hash con agua y hielo, y tamizado en seco." },
      {
        nombre: "Extracciones con solventes",
        detalle: "Etanol, CO₂ supercrítico e hidrocarburos en circuito cerrado: RSO, live resin, shatter y budder.",
      },
      { nombre: "Aceites y tópicos", detalle: "Aceites dosificados en MCT u oliva, cremas y bálsamos." },
    ],
    nota: "Procesamos tu cosecha o te enseñamos a hacerlo. Las extracciones con solventes son solo para personas inscriptas en REPROCANN y organizaciones habilitadas.",
    boton: { texto: "Pedir presupuesto", elige: "Post cosecha y extracciones" },
  },
  {
    id: "formacion",
    titulo: "Formación",
    escena: 4.5,
    tramo: 0.5,
    alto: 260,
    servicios: [
      { nombre: "Talleres", detalle: "Cultivo, cosecha, secado y curado, para grupos chicos." },
      { nombre: "Capacitación de equipos", detalle: "Para clubes y organizaciones, en su propia sala." },
    ],
  },
];

export type Plan = { nombre: string; para: string; precio: string; incluye: string[] };

/** Paquetes de pago único. Cada uno cubre un ciclo completo, de esqueje a curado (unos 4 meses). */
export const planes: Plan[] = [
  {
    nombre: "Autocultivo",
    para: "Para una carpa o un cuarto en casa",
    precio: "USD 300",
    incluye: [
      "Calendario de tu ciclo",
      "Consultas por WhatsApp durante el ciclo",
      "4 videollamadas",
      "6 análisis de laboratorio",
    ],
  },
  {
    nombre: "Sala",
    para: "Para una sala dedicada al cultivo",
    precio: "USD 1.100",
    incluye: [
      "Todo lo del paquete Autocultivo",
      "4 visitas a tu sala",
      "Ajuste de riego, nutrición y clima",
      "20 análisis de laboratorio",
    ],
  },
  {
    nombre: "Club",
    para: "Para clubes y organizaciones",
    precio: "USD 2.600",
    incluye: [
      "Todo lo del paquete Sala",
      "8 visitas a tu sala",
      "Planificación de lotes escalonados",
      "50 análisis de laboratorio, con informe de cada lote",
      "Capacitación del equipo",
    ],
  },
];

/** Servicios que se suman a cualquier plan o se contratan solos. Precio único, en dólares. */
export const extras: { nombre: string; precio: string }[] = [
  { nombre: "Plan de nutrición personalizado, por etapa", precio: "USD 80" },
  { nombre: "Plan de control de plagas", precio: "USD 70" },
  { nombre: "Elección de genéticas", precio: "USD 50" },
  { nombre: "Calendario de lotes escalonados", precio: "USD 150" },
  { nombre: "Diagnóstico de sala existente, con informe", precio: "USD 180" },
  { nombre: "Diseño de sala con plano", precio: "desde USD 300" },
  { nombre: "Cosecha, secado y curado asistidos", precio: "USD 150" },
  { nombre: "Visita extra", precio: "USD 100" },
  { nombre: "Taller grupal, por persona", precio: "USD 50" },
  { nombre: "Pack de 10 análisis", precio: "USD 120" },
  { nombre: "Análisis suelto", precio: "USD 15" },
];

/** Sección Carrera: búsquedas abiertas y a dónde llegan los CV. */
export const carrera = {
  /** Mail que recibe los CV. Vacío = el formulario avisa que falta. */
  email: "",
  frase: "Buscamos gente que cultive con datos y con paciencia.",
  texto:
    "Si querés trabajar con nosotros, mandanos tu CV aunque no veas una búsqueda que encaje justo. Lo leemos y te escribimos cuando aparezca algo para vos.",
  areas: [
    { nombre: "Cultivo", detalle: "Seguimiento de salas, riego, nutrición y manejo de plagas." },
    { nombre: "Armado de salas", detalle: "Electricidad, ventilación, riego y montaje." },
    { nombre: "Laboratorio", detalle: "Preparación de muestras, análisis e informes." },
    { nombre: "Atención y ventas", detalle: "Primer contacto con clientes y armado de propuestas." },
  ],
};

