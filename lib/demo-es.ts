import type { LabelKey } from "./labels";
import type { FlagCode } from "./schema";

/*
 * Fixed Spanish for the sample papers, so the demo needs no AI service.
 * It has not been reviewed by a qualified translator. Do not reuse it for real care.
 * docs/SPANISH-REVIEW.md is made from this file. After a change, run: npx vitest run -u tests/spanish.test.ts
 */

const PLAN: Record<string, string> = {
  s1: "Camine todo lo que pueda sin sentirse mal.",
  s2: "No haga ejercicio fuerte ni trabajo pesado por 2 semanas.",
  s3: "Beba de 6 a 8 vasos de líquido al día, a menos que le hayan dicho que beba menos.",
  w1: "Le cuesta más respirar.",
  w2: "Le duele el pecho.",
  w3: "La fiebre le sube a más de 101.5 grados Fahrenheit.",
  m1: "Tome 1 cápsula de amoxicillin por la boca 3 veces al día por 7 días.",
  m2: "Tome 1 tableta de lisinopril por la boca una vez al día.",
  m3: "Si le silba el pecho, use 2 inhalaciones de su inhalador (albuterol inhaler). Espere de 4 a 6 horas antes de usarlo otra vez.",
  m4: "Deje de tomar ibuprofen.",
  m5: "Sus papeles mencionan prednisone, pero no dicen cuánta tomar. Pregunte antes de tomarla.",
  "m5.why": "Los papeles no dicen cuánta prednisone tomar ni cuándo.",
  a1: "Vea al Dr. Rivera el martes 9 de marzo de 2027 a las 2:30 PM.",
  a2: "Necesita una radiografía del pecho en 6 semanas. Llame a radiología para hacer la cita.",
  q1: "¿Cuánta prednisone debo tomar y por cuánto tiempo?",
};

const LABELS_ES: Record<LabelKey, string> = {
  notCareTeam:
    "PlainRx es una ayuda para leer. No reemplaza a su equipo médico. Puede cometer errores. Siga siempre sus papeles y lo que le diga su equipo médico.",
  emergency: "Si cree que es una emergencia, llame al 911 ahora mismo.",
  machineTranslated:
    "Una computadora hizo esta traducción. Ningún traductor la ha revisado. Pida un intérprete a su equipo médico. Usted tiene derecho a pedirlo.",
  warningSigns: "Cuándo pedir ayuda",
  noWarningSigns:
    "No encontramos una lista de señales de peligro en sus papeles. Pregunte a su equipo médico qué síntomas debe vigilar.",
  steps: "Qué hacer",
  medicines: "Sus medicinas",
  noMedicines: "No encontramos medicinas en sus papeles. Si esperaba alguna, llame a su equipo médico.",
  appointments: "Sus citas",
  noAppointments: "No encontramos citas de seguimiento. Pregunte a su equipo médico si necesita una.",
  questions: "Preguntas para su equipo médico",
  printed: "Sus papeles dicen",
  dose: "Dosis",
  directions: "Instrucciones",
  notPrinted: "No aparece en sus papeles",
  start: "Nueva: empiece a tomarla",
  continue: "Siga tomándola",
  change: "Cambió",
  stop: "DEJE de tomarla",
  unclear: "Pregunte primero",
  notSure: "No estamos seguros de esto. Consulte con su equipo médico.",
  missedDoses:
    "Estas líneas de sus papeles tienen una dosis, pero no las usamos en su lista. Léalas en sus papeles:",
  unclearText: "No se pudieron leer algunas palabras de su foto. A este plan le puede faltar algo.",
  takenToday: "Tomada hoy",
  translationFailed:
    "Algunas partes no pasaron nuestra revisión de traducción, así que están en inglés. Pregunte a un intérprete sobre ellas.",
  hardToRead: "Algunas partes pueden ser difíciles de leer. Pida a su equipo médico que las repase con usted.",
  setReminders: "Poner recordatorios",
  pickTimes:
    "Usted elige las horas. Si no sabe qué horas son mejores, pregunte a su farmacéutico. Creamos un archivo de calendario con alertas para su teléfono o computadora.",
  notDaily:
    "Sin recordatorio: no se toma un número fijo de veces cada día, o sus papeles no lo dicen. Pregunte a su equipo médico.",
  iChecked: "No estábamos seguros de esto. Ya lo consulté con mi equipo médico.",
  timesADay: "Veces al día",
  daysOfReminders: "Días de recordatorios",
  noEndDate:
    "Sus papeles no dicen cuándo dejar esta medicina. No deje de tomarla solo porque se acaben los recordatorios.",
  endDate:
    "Este es el tiempo que sus papeles dicen que debe tomarla. Si ya empezó, pregunte cuál es su último día.",
  time: "Hora",
  visitTime: "Fecha y hora (compare con sus papeles)",
  showNames:
    "Mostrar los nombres de medicinas y clínicas en mi calendario. Las personas que comparten su calendario o ven su pantalla bloqueada podrían leerlos.",
  getReminders: "Obtener mis recordatorios",
  setAllTimes: "Ponga una hora diferente para cada dosis de esta medicina:",
  setOneTime: "Primero ponga al menos una hora.",
  fileReady:
    "Su archivo de recordatorios está listo. Ábralo para agregarlos a su calendario y luego revise que estén bien.",
  keepPlan: "Guardar este plan",
  saveHere:
    "Guardar en este dispositivo. Cualquiera que pueda abrir este navegador puede leerlo. Desactive esto para borrarlo.",
  saveFailed: "No pudimos guardar en este dispositivo. Imprima su plan para conservarlo.",
  print: "Imprimir",
  startOver: "Empezar de nuevo",
  readAll: "Leer mi plan en voz alta",
  readAloud: "Leer en voz alta",
  stopReading: "Dejar de leer",
  readFailed: "La lectura se detuvo antes de terminar. Intente otra vez o lea el plan en la pantalla.",
  noVoice: "Este dispositivo no tiene una voz instalada para este idioma, así que no podemos leer su plan en voz alta.",
  compare: "Compare esta lista con sus papeles. Puede faltar algo.",
};

const FLAGS_ES: Record<FlagCode, string> = {
  model_unsure: "Esta parte de sus papeles no estaba clara.",
  quote_not_found: "No pudimos encontrar esto en las palabras de sus papeles.",
  number_mismatch: "Un número o una palabra aquí no coincide con sus papeles.",
  name_mismatch: "El nombre aquí no coincide con sus papeles.",
  dose_missing: "Sus papeles no muestran una dosis para esta medicina.",
  schedule_unclear: "No pudimos saber cuántas veces al día tomarla.",
  date_mismatch: "La fecha o la hora no coincide con sus papeles.",
  date_missing: "Sus papeles no muestran una fecha y hora completas.",
  unclear_text: "Algunas palabras aquí no se pudieron leer.",
};

export const DEMO_SPANISH: Record<string, string> = {
  ...PLAN,
  ...Object.fromEntries(Object.entries(LABELS_ES).map(([k, text]) => [`label.${k}`, text])),
  ...Object.fromEntries(Object.entries(FLAGS_ES).map(([k, text]) => [`flag.${k}`, text])),
};
