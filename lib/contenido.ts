/** Todo el texto editable del sitio. Los datos entre corchetes están pendientes. */

export const contacto = {
  /** Solo números, con código de país: 5491112345678. Vacío = el formulario avisa que falta. */
  whatsapp: "",
  instagram: "[tu usuario]",
  zona: "[ciudad o región]",
};

/** Título de la portada. */
export const portada = { linea1: "Prendé", linea2: "tu sala" };

/** Aparece cuando se apagan las luces de la sala. */
export const lema = {
  linea1: "Lo que no se ve",
  linea2: "también se cultiva",
  bajada: "El aire, el descanso, la paciencia, el dato anotado. Ahí está nuestro trabajo.",
};

export const nosotros = {
  frase: "Cultivamos, y armamos salas para otros que cultivan.",
  texto:
    "Sabemos lo que cuesta empezar: equipos que sobran, consejos que se contradicen y un primer ciclo que sale como puede. Por eso planificamos antes de comprar y medimos antes de opinar.",
  principios: [
    {
      titulo: "Primero el plano",
      texto: "No comprás nada hasta que el proyecto cierre en el espacio y en el presupuesto.",
    },
    { titulo: "Datos, no mitos", texto: "Clima, luz, pH y análisis de la cosecha. Decidimos con lo que medimos." },
    {
      titulo: "Que aprendas a hacerlo",
      texto: "Te explicamos cada paso para que el próximo ciclo dependa menos de nosotros.",
    },
  ],
};

export type Capitulo = {
  id: string;
  titulo: string;
  /** Número de capítulo de la escena 3D (ver lib/sala.js). */
  escena: number;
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
    id: "formacion",
    titulo: "Formación",
    escena: 4,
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

/** Sección Extracciones: métodos agrupados. */
export const extracciones = {
  frase: "Tu cosecha, en el formato que necesites.",
  texto:
    "Procesamos la flor y el trim de tu cultivo, o te enseñamos a hacerlo. Medimos la potencia de los extractos sólidos con el laboratorio portátil.",
  grupos: [
    {
      nombre: "Sin solventes",
      metodos: [
        { nombre: "Rosin", detalle: "Flor, hash o tamizado prensados con calor y presión." },
        { nombre: "Hash con agua y hielo", detalle: "Bubble hash y ice-o-lator, separado por micronaje." },
        { nombre: "Tamizado en seco", detalle: "Dry sift y kief, con mallas de distintos tamaños." },
      ],
    },
    {
      nombre: "Con solventes",
      metodos: [
        { nombre: "Etanol", detalle: "Extractos full spectrum, RSO y tinturas." },
        { nombre: "CO₂ supercrítico", detalle: "Extracto limpio y fraccionado, sin restos de solvente." },
        {
          nombre: "Hidrocarburos en circuito cerrado",
          detalle: "Live resin, shatter y budder, con purgado al vacío.",
        },
      ],
    },
    {
      nombre: "Aceites y derivados",
      metodos: [
        { nombre: "Aceites dosificados", detalle: "En MCT o en oliva, con la concentración que necesites." },
        { nombre: "Descarboxilado", detalle: "Activación a temperatura controlada, para comestibles y aceites." },
        { nombre: "Tópicos", detalle: "Cremas y bálsamos a partir de tu propio extracto." },
      ],
    },
  ],
  nota: "Las extracciones con solventes se hacen en equipos cerrados, solo para personas inscriptas en REPROCANN y organizaciones habilitadas.",
};
