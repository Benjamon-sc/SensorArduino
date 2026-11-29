import { AlertThresholds } from './sensor.models';

export interface PlantFaq {
  id: string;
  icon: string;
  question: string;
  answer: string;
}

export interface PlantProfile {
  id: 'pitahaya' | 'phalaenopsis' | 'monstera' | 'maracuya' | 'carnivora' | 'custom';
  name: string;
  scientificName?: string;
  category: string;
  icon: string;
  description: string;
  thresholds: AlertThresholds;
  idealVpd: {
    min: number; // en kPa
    max: number; // en kPa
  };
  recommendations: {
    irrigation: string;
    climate: string;
    riskAlert: string;
  };
  faqs: PlantFaq[];
}

export const PLANT_PROFILES: PlantProfile[] = [
  {
    id: 'pitahaya',
    name: 'Pitahaya (Fruta del Dragón)',
    scientificName: 'Hylocereus undatus',
    category: 'Cactácea Exótica',
    icon: '🌵',
    description:
      'Cultivada en el Norte Chico y zona central de Chile. Requiere control contra heladas y exceso de humedad en raíces.',
    thresholds: {
      temp_max: 32,
      temp_min: 10,
      humidity_max: 75,
      humidity_min: 40,
      soil_min: 25,
    },
    idealVpd: { min: 0.9, max: 1.5 },
    recommendations: {
      irrigation:
        'Riega de forma moderada solo cuando el sustrato baje del 25-30% de humedad. El encharcamiento pudre sus raíces rápidamente.',
      climate:
        'Prefiere temperaturas cálidas (18° a 30°C) y buena iluminación. Protege del frío intenso nocturno con malla o invernadero.',
      riskAlert:
        '⚠️ ¡Riesgo térmico o exceso hídrico! Si la temperatura baja de 10°C hay peligro de daño por helada; si el suelo está saturado, suspende el riego.',
    },
    faqs: [
      {
        id: 'sun',
        icon: '☀️',
        question: '¿Cuánto tiempo se recomienda dejarla al sol?',
        answer:
          'Necesita entre 6 y 8 horas diarias de sol directo suave o luz muy brillante. En verano en la zona central de Chile, usa malla raschel (30% sombra) en las horas punta para evitar quemaduras en los cladodios.',
      },
      {
        id: 'water',
        icon: '💧',
        question: '¿Cuántas veces debo regarla al día o a la semana?',
        answer:
          'En primavera-verano basta con 2 a 3 riegos por semana (dejando secar la capa superior entre riegos). En invierno se reduce a 1 vez cada 10-14 días.',
      },
      {
        id: 'temp',
        icon: '🌡️',
        question: '¿Qué temperatura mínima soporta sin dañarse?',
        answer:
          'Su rango óptimo es 18°C a 30°C. Por debajo de 10°C detiene su crecimiento y bajo 4°C sufre daños graves por helada.',
      },
      {
        id: 'soil',
        icon: '🪴',
        question: '¿Qué sustrato y drenaje necesita?',
        answer:
          'Requiere un sustrato muy aireado y con drenaje rápido: mezcla tierra de hoja o compost con perlita, arena gruesa o pumita (50/50).',
      },
    ],
  },
  {
    id: 'phalaenopsis',
    name: 'Orquídea Phalaenopsis',
    scientificName: 'Phalaenopsis spp.',
    category: 'Orquídea Epífita',
    icon: '🌺',
    description:
      'Muy demandada en viveros e interiores en Chile. Exige humedad ambiental estable y sustrato de corteza muy ventilado.',
    thresholds: {
      temp_max: 27,
      temp_min: 15,
      humidity_max: 80,
      humidity_min: 55,
      soil_min: 30,
    },
    idealVpd: { min: 0.5, max: 1.0 },
    recommendations: {
      irrigation:
        'Riega por inmersión cuando las raíces se vean plateadas y la humedad del sustrato baje del 30%. Escurre bien el exceso.',
      climate:
        'Mantén entre 18° y 25°C con humedad relativa sobre 55% y buena circulación de aire sin corrientes frías.',
      riskAlert:
        '⚠️ ¡Ambiente fuera de rango! Aire muy seco (<50%) deshidrata flores y hojas; frío bajo 15°C detiene la floración.',
    },
    faqs: [
      {
        id: 'sun',
        icon: '☀️',
        question: '¿Cuánto tiempo se recomienda dejarla al sol?',
        answer:
          'Nunca sol directo del mediodía porque quema sus hojas. Requiere 8 a 10 horas de luz indirecta brillante (cerca de una ventana con cortina traslúcida).',
      },
      {
        id: 'water',
        icon: '💧',
        question: '¿Cuántas veces debo regarla al día o a la semana?',
        answer:
          'Generalmente 1 vez cada 7 a 10 días (o 2 veces por semana en verano muy caluroso). Sumergir la maceta 10 minutos y escurrir por completo; nunca regar la corona central.',
      },
      {
        id: 'humidity',
        icon: '🌫️',
        question: '¿Cómo mantengo la humedad ideal en casa?',
        answer:
          'Ideal entre 55% y 75%. Puedes colocar la maceta sobre un plato con guijarros y agua (sin que el fondo toque el agua) o usar un humidificador suave.',
      },
      {
        id: 'soil',
        icon: '🪴',
        question: '¿Qué sustrato debo usar?',
        answer:
          'Es epífita, no usa tierra común. Usa corteza de pino tratada, carbón vegetal y un poco de musgo sphagnum para retener humedad sin ahogar las raíces.',
      },
    ],
  },
  {
    id: 'monstera',
    name: 'Monstera Deliciosa',
    scientificName: 'Monstera deliciosa',
    category: 'Tropical de Interior',
    icon: '🪴',
    description:
      'Ícono ornamental en Chile (incluyendo variedades variegatas). Requiere humedad ambiental media-alta y control preciso de riego.',
    thresholds: {
      temp_max: 28,
      temp_min: 14,
      humidity_max: 80,
      humidity_min: 55,
      soil_min: 35,
    },
    idealVpd: { min: 0.6, max: 1.1 },
    recommendations: {
      irrigation:
        'Riega cuando los primeros 3-5 cm de sustrato estén secos (humedad en torno al 35-40%). Evita platos con agua estancada.',
      climate:
        'Le sienta ideal 18° a 26°C con humedad entre 55% y 75% para desarrollar hojas grandes y fenestraciones sanas.',
      riskAlert:
        '⚠️ ¡Cuidado con hojas amarillas o puntas secas! Exceso de agua pudre raíces; aire muy seco (<45%) seca los bordes.',
    },
    faqs: [
      {
        id: 'sun',
        icon: '☀️',
        question: '¿Cuánto tiempo se recomienda dejarla al sol?',
        answer:
          'Prefiere 6 a 8 horas de luz indirecta abundante. Tolera 1-2 horas de sol suave de la mañana, pero el sol directo fuerte quema sus hojas.',
      },
      {
        id: 'water',
        icon: '💧',
        question: '¿Cuántas veces debo regarla al día o a la semana?',
        answer:
          'En primavera-verano riega 1 a 2 veces por semana según la lectura del sensor de suelo. En otoño-invierno, cada 10 a 14 días.',
      },
      {
        id: 'humidity',
        icon: '🌫️',
        question: '¿Por qué se ponen cafés las puntas de las hojas?',
        answer:
          'Suele ocurrir por aire demasiado seco (calefacción en invierno en Chile) o falta de riego. Mantén la humedad sobre 55% y limpia el polvo de sus hojas.',
      },
      {
        id: 'tutor',
        icon: '🪵',
        question: '¿Necesita tutor para crecer mejor?',
        answer:
          'Sí, es trepadora. Un tutor de musgo húmedo ayuda a sus raíces aéreas a anclarse, absorbiendo humedad extra y generando hojas más grandes.',
      },
    ],
  },
  {
    id: 'maracuya',
    name: 'Maracuyá',
    scientificName: 'Passiflora edulis',
    category: 'Frutal Trepador',
    icon: '🍈',
    description:
      'Frutal exótico de alto valor cultivado en microclimas e invernaderos chilenos. Muy sensible a heladas y estrés hídrico.',
    thresholds: {
      temp_max: 30,
      temp_min: 12,
      humidity_max: 80,
      humidity_min: 50,
      soil_min: 40,
    },
    idealVpd: { min: 0.7, max: 1.2 },
    recommendations: {
      irrigation:
        'Requiere humedad constante en suelo (40-65%) durante floración y cuaja de frutos, sin llegar a encharcar.',
      climate:
        'Óptimo entre 20° y 28°C. Protege de vientos fríos y heladas invernales bajo cubierta o malla térmica.',
      riskAlert:
        '⚠️ ¡Alerta climática! Temperaturas bajo 12°C detienen la floración y las heladas dañan el follaje. Revisa la humedad del suelo.',
    },
    faqs: [
      {
        id: 'sun',
        icon: '☀️',
        question: '¿Cuánto tiempo se recomienda dejarla al sol?',
        answer:
          'Necesita al menos 6 horas diarias de sol pleno para florecer y dar frutos dulces. Si está en invernadero, asegúrate de que reciba máxima luminosidad.',
      },
      {
        id: 'water',
        icon: '💧',
        question: '¿Cuántas veces debo regarla al día o a la semana?',
        answer:
          'En verano o días calurosos requiere riego frecuente: 3 a 4 veces por semana (o goteo diario corto). En invierno basta 1 a 2 veces por semana.',
      },
      {
        id: 'temp',
        icon: '🌡️',
        question: '¿Cómo protegerla del frío en Chile?',
        answer:
          'Evita exponerla a menos de 10-12°C. Usa malla antiheladas en invierno o cultívala junto a muros orientados al norte que acumulen calor.',
      },
      {
        id: 'pollination',
        icon: '🐝',
        question: '¿Cómo lograr que dé frutos si está en interior o invernadero?',
        answer:
          'Si no entran abejas o abejorros, puedes polinizar manualmente con un pincel suave pasando polen entre flores abiertas durante la tarde.',
      },
    ],
  },
  {
    id: 'carnivora',
    name: 'Planta Carnívora (Venus)',
    scientificName: 'Dionaea muscipula',
    category: 'Carnívora de Turbera',
    icon: '🪰',
    description:
      'Especie exótica muy popular entre coleccionistas en Chile. Requiere agua pura sin minerales y sustrato siempre húmedo.',
    thresholds: {
      temp_max: 28,
      temp_min: 10,
      humidity_max: 85,
      humidity_min: 60,
      soil_min: 65,
    },
    idealVpd: { min: 0.3, max: 0.7 },
    recommendations: {
      irrigation:
        'Mantén el sustrato siempre húmedo (sobre 65%) usando método de bandeja con agua destilada, desmineralizada o de lluvia.',
      climate:
        'Humedad ambiental alta (60-80%) y temperatura templada (15° a 26°C). En invierno entra en dormancia natural con frío suave.',
      riskAlert:
        '⚠️ ¡Peligro de deshidratación! Si el sustrato baja del 60%, las trampas colapsan rápido. Usa siempre agua sin sales minerales.',
    },
    faqs: [
      {
        id: 'sun',
        icon: '☀️',
        question: '¿Cuánto tiempo se recomienda dejarla al sol?',
        answer:
          'Le encanta la luz intensa: 4 a 6 horas de sol directo suave (ideal de mañana) para que el interior de sus trampas tome un color rojizo saludable.',
      },
      {
        id: 'water',
        icon: '💧',
        question: '¿Cuántas veces debo regarla al día o a la semana?',
        answer:
          'No se riega desde arriba: mantén siempre 1 a 2 cm de agua en un platito bajo la maceta (método de bandeja), rellenando cada 2-3 días según evaporación.',
      },
      {
        id: 'water_type',
        icon: '🧪',
        question: '¿Puedo regarla con agua de la llave?',
        answer:
          '¡Nunca! El agua potable de Chile tiene sales y cloro que queman sus raíces en semanas. Usa exclusivamente agua destilada, de ósmosis inversa o de lluvia.',
      },
      {
        id: 'feeding',
        icon: '🪲',
        question: '¿Debo darle insectos o fertilizante?',
        answer:
          'Jamás uses fertilizante en el sustrato. Ella caza sus propios insectos al aire libre; no actives sus trampas con el dedo porque gastan mucha energía.',
      },
    ],
  },
  {
    id: 'custom',
    name: 'Personalizado',
    scientificName: 'Configuración libre',
    category: 'Personalizado',
    icon: '⚙️',
    description:
      'Define tus propios valores de temperatura, humedad y riego según la planta o cultivo específico que quieras monitorear.',
    thresholds: {
      temp_max: 30,
      temp_min: 15,
      humidity_max: 80,
      humidity_min: 35,
      soil_min: 30,
    },
    idealVpd: { min: 0.8, max: 1.2 },
    recommendations: {
      irrigation:
        'Ajusta la frecuencia de riego según el umbral mínimo de humedad de suelo que configuraste y el drenaje de tu maceta.',
      climate:
        'Procura mantener la temperatura y humedad dentro de los rangos personalizados que definiste.',
      riskAlert:
        '⚠️ Los sensores detectaron valores fuera de tus límites configurados. Revisa el estado de tu cultivo.',
    },
    faqs: [
      {
        id: 'sun',
        icon: '☀️',
        question: '¿Cómo calcular cuánta luz necesita mi planta?',
        answer:
          'Observa el grosor de las hojas: hojas gruesas o cerosas suelen tolerar sol directo (6+ h); hojas delgadas y grandes prefieren luz indirecta brillante.',
      },
      {
        id: 'water',
        icon: '💧',
        question: '¿Cómo calibrar la frecuencia de riego con el sensor?',
        answer:
          'Revisa la lectura de Humedad de Suelo tras regar (100% o saturado) y observa cuándo la planta empieza a pedir agua para fijar ese porcentaje como tu mínimo.',
      },
      {
        id: 'vpd',
        icon: '🔬',
        question: '¿Qué es el VPD y por qué aparece en el panel?',
        answer:
          'El Déficit de Presión de Vapor (kPa) combina temperatura y humedad del aire para indicar qué tan fácil transpira tu planta. Entre 0.6 y 1.2 kPa suele ser ideal para la mayoría.',
      },
    ],
  },
];

/**
 * Calcula el Déficit de Presión de Vapor (VPD) en kPa utilizando la fórmula de Tetens.
 * @param tempC Temperatura en grados Celsius
 * @param humidityPct Humedad relativa en porcentaje (0 - 100)
 */
export function calculateVPD(tempC: number, humidityPct: number): number {
  if (tempC === null || tempC === undefined || humidityPct === null || humidityPct === undefined) {
    return 0;
  }
  const vpsat = 0.61078 * Math.exp((17.27 * tempC) / (tempC + 237.3));
  const vpair = vpsat * (Math.max(0, Math.min(100, humidityPct)) / 100);
  const vpd = vpsat - vpair;
  return Math.round(vpd * 100) / 100;
}
