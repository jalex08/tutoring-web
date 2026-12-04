/**
 * Spanish text for /es/. One entry per data-i18n key in www/index.html.
 *
 *   data-i18n="key"            -> replaces the element's inner HTML
 *   data-i18n-ph="key"         -> replaces the placeholder
 *   data-i18n-attr="attr:key"  -> replaces that attribute (e.g. aria-label)
 *
 * Head tags (title, description, Open Graph) use the "meta*" / "og*" keys.
 * After editing, run `npm run build` to regenerate www/es/index.html.
 */
module.exports = {
  // <head>
  metaTitle: "Tutor de matemáticas, física e ingeniería en Miami y Broward",
  metaDesc: "Tutorías de matemáticas, física e ingeniería para secundaria y universidad. En línea o en persona en Miami-Dade y Broward, en español o inglés.",
  ogDesc: "Tutorías de matemáticas, física e ingeniería para secundaria y universidad, en línea o en el sur de Florida. En español o en inglés.",
  jobTitle: "Tutor de matemáticas, física e ingeniería",

  // labels for assistive tech
  waLabel: "Escríbele a Jose por WhatsApp",
  navLabel: "Principal",
  langLabel: "Idioma",
  photoAlt: "Jose Diaz",

  skip: "Saltar al contenido",
  markSub: "Tutorías de matemáticas, física e ingeniería",
  navSubjects: "Materias", navHow: "Cómo funciona", navAbout: "Sobre mí", navRates: "Precios", navFaq: "Preguntas",
  ctaShort: "Agenda una llamada gratis",
  heroTitle: "Matemáticas y física, de la mano de un ingeniero que las usa todos los días.",
  heroLede: "Tutorías individuales y en grupos pequeños para estudiantes de secundaria y universidad. En línea desde cualquier lugar, o en persona en Broward y Miami-Dade, en español o en inglés.",
  ctaMini: "Llamada gratis",
  ctaLong: "Agenda una llamada gratis de 20 minutos",
  ctaRates: "Ver precios",
  fact1: "<strong>Tutor desde 2016</strong>",
  fact2: "<strong>Más de 15 años</strong> como ingeniero",
  fact3: "<strong>Español e inglés</strong>",
  svgTitle: "Proyectil: halla el alcance R",
  svgGiven: "Datos: v₀ = 20 m/s, θ = 30°, g = 9.8 m/s²",
  svgNote: "← como en AP Physics 1",
  svgCap: "Un problema resuelto de tiro parabólico: lanzado a 20 m/s y 30 grados, recorre unos 35.3 metros.",

  // hero class picker: chips, course lines, and the five other worked problems
  pickLabel: "Elige tu materia:",
  tabPhysics: "Física", tabAlgebra: "Álgebra", tabGeometry: "Geometría y trigonometría",
  tabCalculus: "Cálculo", tabCircuits: "Circuitos", tabC: "C y microcontroladores",
  coursePhysics: "High school y universidad · Física, AP Physics 1 y C, Física I",
  courseAlgebra: "High school · Álgebra 2, Precálculo",
  courseGeometry: "High school · Geometría (EOC, honors), Precálculo y trigonometría, SAT",
  courseCalculus: "AP Calc BC · Cálculo II en la universidad",
  courseCircuits: "Ingeniería · Circuitos eléctricos I, Física II",
  courseC: "Ingeniería · Programación en C, Microcontroladores y sistemas embebidos",
  algTitle: "Interés: ¿cuándo llegan $2,000 a $5,000?",
  algGiven: "Datos: 6 % anual, compuesto mensualmente",
  algNote1: "← saco ln a ambos lados",
  algAns: "t ≈ 15.3 años",
  algNote: "← como en Álgebra 2 y Precálculo",
  algCap: "$2,000 invertidos al 6 % compuesto mensualmente llegan a $5,000 en unos 15.3 años.",
  geoTitle: "Dos ángulos: ¿qué altura tiene el edificio?",
  geoGiven: "Datos: 40°, y 58° tras acercarte 50 m",
  geoNote1: "← la misma h",
  geoNote: "Geometría honors y Precálculo →",
  geoCap: "Dos ángulos de elevación, 40° y 58°, medidos a 50 m de distancia dan una altura de unos 88.2 m.",
  calcTitle: "Volumen de un sólido de revolución",
  // √ is drawn (Kalam has no glyph): the <use> sits in the gap left by dx, positioned for this text's width
  calcGiven: '<text class="hand-g" x="54" y="64" font-size="17">Datos: y = <tspan dx="12">x, 0 ≤ x ≤ 4, gira alrededor del eje x</tspan></text><use class="rad" href="#rad" x="139.2" y="64"/>',
  calcNote1: "← discos",
  calcAns: "V = 8π ≈ 25.1 unidades³",
  calcNote: "como en AP Calc BC y Cálculo II",
  calcCap: "La región bajo y = raíz de x de 0 a 4, girada alrededor del eje x, tiene volumen 8 pi, unos 25.1.",
  rcTitle: "Circuito RC: voltaje después de 1 s",
  rcGiven: "Datos: 12 V, R = 10 kΩ, C = 100 µF, descargado",
  rcNote: "como en Circuitos I y Física II",
  rcCap: "Una fuente de 12 V que carga un capacitor de 100 microfaradios a través de 10 kiloohmios llega a unos 7.59 V en 1 segundo.",
  cTitle: "Enciende un LED sin tocar los demás",
  cGiven: "Datos: LED en el bit 5 de PORTB (pin 13 del Arduino Uno)",
  cStep: "el OR deja cada 1 y enciende el bit 5",
  cNote1: "← apaga los otros 7",
  cNote: "como en Programación en C y Microcontroladores",
  cCap: "Poner en 1 el bit 5 de PORTB con una máscara OR enciende un LED sin cambiar los otros siete pines.",
  m1: "Mi meta no es enseñarte.", m2: "Es que aprendas.", mSig: "Jose",
  subTitle: "Lo que enseño",
  subLede: "De secundaria a ingeniería universitaria, un mismo enfoque: entender por qué funciona el método y practicar hasta que salga solo.",
  hsTitle: 'Secundaria (<span lang="en">high school</span>)', hsLede: 'Grados 9 a 12, incluidos <span lang="en">honors</span>, AP y <span lang="en">dual enrollment</span>.',
  hs1: "Álgebra 1 y 2", hs1n: 'incluye preparación para el <a href="/es/examenes/eoc-algebra-1/">EOC de Florida</a> (Álgebra 1)',
  hs2: "Geometría", hs2n: 'incluye preparación para el <a href="/es/examenes/?for=g10">EOC de Florida</a>',
  hs3: "Precálculo y trigonometría", hs4: '<a href="/es/examenes/?for=g11">AP Calculus AB y BC</a>',
  hs5: 'Física y <a href="/es/examenes/?for=g11">AP Physics 1, 2, C</a>', hs6: '<a href="/es/examenes/?for=g11">Matemáticas del SAT y ACT</a>',
  uTitle: "Universidad", uLede: "Matemáticas y física para carreras STEM, pre-medicina e ingeniería.",
  u1: '<a href="/es/universidad/calculo/">Álgebra universitaria y precálculo</a>', u2: '<a href="/es/universidad/calculo/">Cálculo I, II y III</a>', u3: "Ecuaciones diferenciales",
  u4: '<a href="/es/universidad/fisica/">Física I y II</a>', u4n: "con álgebra o con cálculo",
  uAll: 'Todos los cursos universitarios <span aria-hidden="true">→</span>',
  u5: '<a href="/es/examenes/?for=college">Repasos para parciales y finales</a>', u5n: "individuales o en grupo",
  u6: '<a href="/es/examenes/?for=college">Física y matemáticas del MCAT</a>', u6n: "sección Chem/Phys, para quienes van a medicina",
  eTitle: "Cursos de ingeniería",
  eLede: "Para estudiantes de ingeniería eléctrica y de computación. Son los temas con los que trabajo a diario como ingeniero, así que vemos la teoría y cómo se usa en hardware real.",
  eNote: "¿No ves tu curso?", syllabusBtn: "Envíame el programa", syllabusMail: "o por correo",
  e1: "Circuitos eléctricos I y II", e1n: "DC, AC, transitorios", e2: "Diseño lógico digital",
  e3: "Programación", e3n: "C, C++, Python", e4: "Microcontroladores y sistemas embebidos",
  schTitle: "Tutorías para cursos en", schUM: "Universidad de Miami",
  schFIUc: "Florida International University, Miami", schFAUc: "Florida Atlantic University, Boca Raton",
  schNote: 'También estudiantes de <span lang="en">high school</span> en Broward y Miami-Dade, y en línea desde cualquier lugar.',
  howTitle: "Cómo funciona",
  s1t: "Llamada inicial gratis", s1p: "20 minutos para revisar el curso, el programa y en qué te atascas. Sin compromiso.",
  s2t: "Un plan según tus exámenes", s2p: "Organizo los temas según tus fechas de examen, para que cada sesión se enfoque en lo que viene.",
  s3t: "Lo que aprendes, se queda", s3p: "Resolvemos problemas juntos hasta que puedas hacerlos solo, y luego practicamos en condiciones de examen.",
  aiTitle: "¿Por qué un tutor si existe la IA?",
  aiLead1: "La IA te explica cualquier tema a las 2 de la mañana.", aiLead2: "Pero no puede hacer el examen por ti.",
  ai1t: "Encuentro el punto débil.", ai1p: "La IA responde lo que preguntas. Yo encuentro el paso que no sabes que te falta.",
  ai2t: "Practicas sin ella.", ai2p: "El día del examen no hay IA. Entrenamos para ese momento en que estás tú solo frente al problema.",
  ai3t: "Te enseño a usarla bien.", ai3p: "Cómo verificar sus respuestas, detectar sus errores y usarla para estudiar, no para saltarte el estudio.",
  aboutTitle: "Sobre mí",
  about1: "Soy Jose Diaz, ingeniero con más de 15 años diseñando electrónica y firmware para dispositivos médicos y sistemas aeroespaciales.",
  about2: "Estudié ingeniería en la Universidad Tecnológica de La Habana (CUJAE) y me gradué 5.º de un grupo que empezó con 150 estudiantes. Allí empecé a enseñar en segundo año como alumno ayudante de matemáticas y física. Doy tutorías en Estados Unidos desde 2016, desde middle school hasta la universidad.",
  about3: "Mi enfoque es sencillo: te muestro por qué funciona un método, no solo los pasos, para que siga teniendo sentido el día del examen. Y como uso estas matemáticas en mi trabajo, te puedo mostrar dónde aparecen de verdad.",
  c0: "<strong>CUJAE</strong>ingeniero graduado de la Universidad Tecnológica de La Habana. 5.º de 150.",
  c1: "<strong>Desde 2016</strong>dando tutorías en EE. UU.",
  c2: "<strong>Más de 15 años</strong>como ingeniero en la industria",
  liLink: "Ver mi experiencia en LinkedIn",
  revTitle: "Lo que dicen estudiantes y padres",
  ratesTitle: "Precios", ratesLede: "Las sesiones son de 60 minutos, en línea o en persona. La llamada inicial siempre es gratis.",
  r1t: "Secundaria, individual", r1p: "Sesiones semanales o preparación de exámenes cuando lo necesites.",
  perHour: "por hora",
  r2t: '<span lang="en">High school</span>, mensual', r2p: '<span data-price="plan.hs-monthly.sessions">8</span> sesiones al mes, los mismos días y horas cada semana.',
  r2s: '<span data-price="plan.hs-monthly.perHour">unos $54/hora</span>, ahorras <span data-price="plan.hs-monthly.save">$91</span>',
  r3t: "Universidad, individual", r3p: "Cálculo, ecuaciones diferenciales, física y preparación para el MCAT.",
  r4t: "Universidad, semestre", r4p: '<span data-price="plan.college-semester.sessions">12</span> sesiones individuales organizadas alrededor de tus parciales y tu final.',
  r4s: '<span data-price="plan.college-semester.perHour">unos $75/hora</span>, ahorras <span data-price="plan.college-semester.save">$181</span>',
  r5t: "Repaso en grupo para exámenes", r5p: "De 3 a 5 estudiantes del mismo curso, sesión de 2 horas antes de un parcial o final.", r5s: "por estudiante, por hora",
  r6t: "Cursos de ingeniería, individual", r6p: "Circuitos, lógica digital, programación y sistemas embebidos.",
  r7t: "Ingeniería, semestre", r7p: '<span data-price="plan.engineering-semester.sessions">12</span> sesiones individuales de tu curso de ingeniería, organizadas alrededor de tus parciales y tu final.',
  r7s: '<span data-price="plan.engineering-semester.perHour">unos $92/hora</span>, ahorras <span data-price="plan.engineering-semester.save">$221</span>',
  ratesAside: '¿Dos estudiantes juntos o algo a tu medida? <a href="#contact">Hablemos</a>.',
  guarantee: "<strong>Si tu primera sesión no vale la pena, no la pagas.</strong> Estudiantes nuevos, uno por familia. Avísame en las 24 horas siguientes.",
  pT: "Planes mensuales y semestrales", pP: "Pagas por adelantado, mantienes un horario fijo cada semana y ahorras.", pPrice: 'Ahorra alrededor de un <span data-price="badge">17%</span>', pMore: "Ver detalles",
  moreQ: "Tengo más preguntas",
  ratesNote: "Las sesiones en persona en Broward y Miami-Dade tienen el mismo precio. Los planes se pagan al inicio. Planes mensuales: las sesiones que no uses pasan al mes siguiente y luego vencen. Los planes semestrales son válidos durante el semestre en curso.",
  faqTitle: "Preguntas",
  q1: "¿Das tutorías en línea o en persona?", a1: "Ambas. Las sesiones en línea funcionan desde cualquier lugar con una laptop o tablet. Las presenciales son en Broward y Miami-Dade, en tu casa, una biblioteca o el campus.",
  q2: "¿Las sesiones son en español o en inglés?", a2: "En el idioma que te ayude a aprender. Muchos estudiantes mezclan ambos, y como los exámenes son en inglés, practicamos también el vocabulario.",
  q3: "¿Los padres pueden recibir reportes de progreso?", a3: "Sí. Para estudiantes de secundaria puedo enviar a los padres un resumen breve después de cada sesión: qué vimos y qué practicar.",
  q4: "¿Me haces la tarea o los trabajos evaluados?", a4: "No. Te ayudo a entender cómo resolver problemas parecidos para que hagas tú mismo los trabajos evaluados. Eso es también lo que te prepara para el examen.",
  q5: "¿Y si necesito cancelar?", a5: "Puedes reprogramar gratis con al menos 24 horas de aviso. Las sesiones canceladas con menos aviso se cobran completas.",
  q7: "¿Y si la primera sesión no te sirve?", a7: "Avísame en las 24 horas siguientes y te devuelvo el pago completo, sin tener que explicar por qué. Es para estudiantes nuevos, uno por familia. Si compraste un plan, te devuelvo el plan completo.",
  q6: "Mi examen es la semana que viene. ¿Es muy tarde?", a6: "No, pero reserva pronto. Las semanas de exámenes se llenan primero. Un repaso enfocado en los temas que van a evaluar todavía puede marcar una gran diferencia.",
  shareT1: "¿No es para ti?", shareT2: "Quizás sí para alguien que conoces.",
  shareP: "Un amigo con Cálculo II, un primo con el EOC encima, alguien de tu clase de Circuitos.",
  shareBtn: "Compártelo", shareWa: "Envíalo por WhatsApp", shareCopy: "Copiar enlace", shareCopied: "Enlace copiado",
  shareText: "Te paso este tutor de matemáticas, física e ingeniería en el sur de la Florida. Es ingeniero, enseña en inglés y en español, y la primera llamada de 20 minutos es gratis:",
  shareUrl: "https://josediaztutoring.com/es/?src=share",
  // no-JS WhatsApp link: "https://wa.me/?text=" + encodeURIComponent(shareText + " " + shareUrl)
  shareWaHref: "https://wa.me/?text=Te%20paso%20este%20tutor%20de%20matem%C3%A1ticas%2C%20f%C3%ADsica%20e%20ingenier%C3%ADa%20en%20el%20sur%20de%20la%20Florida.%20Es%20ingeniero%2C%20ense%C3%B1a%20en%20ingl%C3%A9s%20y%20en%20espa%C3%B1ol%2C%20y%20la%20primera%20llamada%20de%2020%20minutos%20es%20gratis%3A%20https%3A%2F%2Fjosediaztutoring.com%2Fes%2F%3Fsrc%3Dshare",
  contactTitle: "Agenda tu llamada gratis",
  contactLede: "Cuéntame el curso y en qué te atascas. Te respondo en un día hábil para coordinar una llamada de 20 minutos.",
  wa: "Escríbeme por WhatsApp",
  formPromise: "Intro gratis de 20 minutos. Y si tu primera sesión no vale la pena, no la pagas.",
  err: "Escribe tu nombre y tu correo para poder responderte.",
  fName: "Nombre", fEmail: "Correo electrónico", fPhone: "Teléfono", optional: "(opcional)", fLevel: "Nivel",
  oHs: "Secundaria (high school)", oU: "Universidad", oE: "Universidad, curso de ingeniería",
  fCourse: "Curso", phCourse: "p. ej., Calculus II en FIU",
  fMsg: "¿En qué necesitas ayuda?", phMsg: "Fechas de examen, temas difíciles, en línea o en persona…",
  send: "Enviar solicitud", sendNote: "Recibirás un correo de confirmación y te respondo en un día hábil.",
  foot: "Tutorías de matemáticas, física e ingeniería, en línea y en el sur de Florida.",
  footArea: "En persona en Broward y Miami-Dade · En línea desde cualquier lugar",
  footExams: "Calendario de exámenes",
  footResources: "Recursos",
  footCollege: "Cursos universitarios",
  navResources: "Recursos",
  // compact header (< 960px): the menu button's accessible names by state (the button is icon only)
  menuOpen: "Abrir menú", menuClose: "Cerrar menú",
  toolsTitle: "Herramientas interactivas gratis",
  toolsLede: "Herramientas que hice para mis estudiantes. Mueve los controles y mira cómo funcionan las matemáticas.",
  toolsAll: "Todos los recursos",
  toolsDots: "Elige una herramienta", toolsDot: "Tarjeta {n} de {total}: {title}",
  footGbp: "Encuéntranos en Google",
  footReview: "Deja tu reseña",
  footContact: "Contacto",
  footWaDetail: "Respuesta más rápida", footCall: "Llamar o escribir", footEmail: "Correo", footLiDetail: "Trayectoria profesional",
  footPolicies: "Políticas", footPrivacy: "Privacidad", footTerms: "Términos", footA11y: "Accesibilidad",
  footFine: "Servicio independiente de tutorías. Sin afiliación con las instituciones mencionadas en este sitio.",
  required: "(obligatorio)",
  formNote: 'Al enviar este formulario, aceptas la <a href="/es/privacidad/">Política de privacidad</a>. Si el estudiante es menor de 18 años, lo debe enviar su padre, madre o tutor legal, o estar incluido.',

  // ===== Legal pages (pages/*.html -> /es/privacidad/, /es/terminos/, /es/accesibilidad/) =====
  // Approved text: change wording only together with the English page.
  crumbLabel: "Ruta de navegación", crumbHome: "Inicio",
  tocTitle: "En esta página",
  lastUpdated: "Última actualización:", lastReviewed: "Última revisión:",

  // --- Política de privacidad ---
  ppTitle: "Política de privacidad | Jose Diaz Tutoring",
  ppDesc: "Cómo Jose Diaz Tutoring recoge, usa y protege tu información, qué servicios la reciben y cómo puedes verla, corregirla o borrarla.",
  ppH1: "Política de privacidad",
  ppSummary: `
      <h2 id="summary-title">En resumen</h2>
      <ul>
        <li>Solo recojo lo que tú me envías y estadísticas básicas de las visitas al sitio. Nunca lo vendo ni lo uso para anuncios dirigidos.</li>
        <li>Lo uso para responderte y organizar tus sesiones.</li>
        <li>Puedes pedirme en cualquier momento ver, corregir o borrar tu información: <a href="mailto:jose@josediaztutoring.com">jose@josediaztutoring.com</a>.</li>
      </ul>
    `,
  ppWho: `
      <h2>Quién soy</h2>
      <p>Jose Diaz Tutoring es un negocio de Jose Alexis Diaz, que trabaja por cuenta propia (<i lang="en">sole proprietor</i>) en Florida. En esta política, "yo" soy yo, el tutor.</p>
      <p>Esta política cubre josediaztutoring.com, su versión en español y la información que manejo cuando me contactas o tomas sesiones conmigo.</p>
    `,
  ppCollect: `
      <h2>Qué información recojo</h2>
      <table>
        <thead><tr><th scope="col">De dónde viene</th><th scope="col">Qué es</th></tr></thead>
        <tbody>
          <tr><td>El formulario de reserva</td><td>Tu nombre, correo, teléfono, el nivel del estudiante, la materia y en qué necesitas ayuda.</td></tr>
          <tr><td>Correo y WhatsApp</td><td>Lo que decidas enviarme.</td></tr>
          <tr><td>Si empiezas a tomar sesiones</td><td>Fechas de las sesiones, materias, notas de progreso y registros de pago (monto, fecha y método). No guardo números de tarjeta.</td></tr>
          <tr><td>Automáticamente, al visitar el sitio</td><td>Tu dirección IP, el tipo de navegador y de dispositivo, las páginas que visitas, desde qué página llegaste y qué botones del sitio usas. Mira <a href="#cookies-y-analitica">Cookies y analítica</a>.</td></tr>
        </tbody>
      </table>
    `,
  ppUse: `
      <h2>Para qué la uso</h2>
      <ul>
        <li>Para responder tu solicitud y coordinar tu llamada de introducción.</li>
        <li>Para programar y dar tus sesiones, y enviarte confirmaciones, recordatorios y cambios de horario.</li>
        <li>Para cobrar y llevar mis registros de impuestos.</li>
        <li>Para mantener el sitio seguro y bloquear el spam.</li>
        <li>Para ver, solo en números totales, qué páginas y botones son útiles, y así mejorar el sitio.</li>
      </ul>
      <p>No vendo tu información personal ni la uso para publicidad dirigida.</p>
    `,
  ppShare: `
      <h2>Con quién la comparto</h2>
      <p>Solo con los servicios que hacen funcionar mi negocio, y solo lo que cada uno necesita:</p>
      <table>
        <thead><tr><th scope="col">Proveedor</th><th scope="col">Para qué sirve</th><th scope="col">Qué recibe</th></tr></thead>
        <tbody>
          <tr><td>Google Cloud (App Engine)</td><td>Aloja el sitio</td><td>Datos técnicos de cada visita</td></tr>
          <tr><td>Google Analytics (mediante Google Tag Manager)</td><td>Cuenta las visitas</td><td>Un identificador de cookie, las páginas y los clics en botones, y una ubicación aproximada. Nunca tu nombre, correo ni teléfono.</td></tr>
          <tr><td>Google Ads</td><td>Mide qué anuncios terminan en llamadas agendadas</td><td>Un identificador del clic en el anuncio y si esa visita agendó una llamada (sin nombre, correo, teléfono ni respuestas de la reserva)</td></tr>
          <tr><td>Google Fonts</td><td>Carga las fuentes del sitio</td><td>Tu dirección IP y tu tipo de navegador</td></tr>
          <tr><td>Cal.com</td><td>Agenda, si reservas tu llamada de introducción en línea</td><td>Tu nombre, tu correo y tus respuestas a las preguntas de la reserva</td></tr>
          <tr><td>SMTP2GO</td><td>Entrega mis correos</td><td>Tu nombre, tu correo y el mensaje</td></tr>
          <tr><td>Amazon Web Services</td><td>Hace funcionar mi servidor de correo</td><td>Los correos que me envías</td></tr>
          <tr><td>WhatsApp (Meta)</td><td>Mensajería, solo si me escribes por ahí</td><td>Lo que envíes, según los términos de WhatsApp</td></tr>
        </tbody>
      </table>
      <p>También comparto información cuando la ley lo exige, por ejemplo ante una citación o una orden judicial. No comparto información personal con otras empresas para su propio marketing.</p>
    `,
  ppCookies: `
      <h2>Cookies y analítica</h2>
      <p>Uso Google Analytics, que se carga mediante Google Tag Manager, para contar las visitas y ver qué páginas y botones se usan.</p>
      <ul>
        <li>Crea dos cookies de este sitio. Duran hasta 2 años e identifican tu navegador, no a ti.</li>
        <li>Google usa tu dirección IP para estimar tu ubicación aproximada (la ciudad). Google Analytics no registra ni guarda direcciones IP.</li>
        <li>Google Signals, el remarketing y la personalización de anuncios están desactivados. Nunca envío tu nombre, correo ni teléfono a Analytics.</li>
        <li>Me anuncio en la Búsqueda de Google. Si llegas al sitio haciendo clic en uno de mis anuncios, el enlace lleva un identificador del clic, y Google Analytics le dice a Google Ads si esa visita agendó una llamada, para saber qué anuncios funcionan. Google Ads no recibe tu nombre, tu correo, tu teléfono ni tus respuestas de la reserva, y no te muestro anuncios en otros sitios por haber visitado este.</li>
        <li>Aparte de la preferencia de idioma (abajo), el sitio no usa otras cookies, píxeles de publicidad ni rastreadores de redes sociales.</li>
      </ul>
      <p><strong>Preferencia de idioma:</strong> si usas el selector English/Español, el sitio guarda una pequeña cookie (lang) durante un año para abrirse en tu idioma la próxima vez. Solo contiene "en" o "es" y no se usa para analítica ni publicidad.</p>
      <p><strong>Tus opciones:</strong> puedes bloquear o borrar las cookies en la configuración de tu navegador, o instalar el <a href="https://tools.google.com/dlpage/gaoptout" rel="noopener">complemento de Google para no ser medido por Analytics</a>. El sitio funciona igual en ambos casos. Para saber más, lee <a href="https://policies.google.com/technologies/partner-sites?hl=es" rel="noopener">cómo usa Google la información de los sitios que usan sus servicios</a>.</p>
      <h3>"No rastrear" (<span lang="en">Do Not Track</span>)</h3>
      <p>Analytics mide las visitas a lo largo del tiempo solo en este sitio. El sitio no te rastrea en otros sitios web ni te muestra anuncios, y no permito que otras empresas recojan información aquí para seguirte en otros sitios. Por eso, el sitio no responde de forma distinta a las señales de "No rastrear".</p>
    `,
  ppChildren: `
      <h2>Menores de edad</h2>
      <ul>
        <li>Mis servicios son para estudiantes de <i lang="en">high school</i>, estudiantes universitarios y sus padres. El sitio no está dirigido a niños menores de 13 años, y no recojo información de ellos a sabiendas.</li>
        <li>Si el estudiante es menor de 18 años, su padre, madre o tutor legal debe enviar el formulario o estar en copia.</li>
        <li>Si me entero de que recogí información de un niño menor de 13 años sin el consentimiento de sus padres, la borro.</li>
        <li>Las reglas sobre sesiones presenciales y grabaciones están en los <a href="/es/terminos/">Términos del servicio</a>.</li>
      </ul>
    `,
  ppTools: `
      <h2>Herramientas interactivas</h2>
      <p>Las herramientas interactivas gratis de <a href="/es/recursos/">Recursos</a> funcionan por completo en tu navegador. Nada de lo que escribes o ajustas en ellas me llega, y nada se guarda entre visitas. Cada herramienta funciona aislada del resto del sitio, así que no puede leer tus cookies ni las páginas y formularios de este sitio. Los ajustes de la herramienta pueden aparecer en la dirección de la página (después del #) para que puedas compartir el enlace; esa parte de la dirección tampoco se envía a mi servidor. Algunas herramientas cargan código o fuentes de redes públicas de contenido (como Google Fonts o jsDelivr), que reciben tu dirección IP como cualquier sitio web.</p>
    `,
  ppAi: `
      <h2>Herramientas de IA</h2>
      <p>No pongo nombres ni datos de contacto de los estudiantes en herramientas de IA. Cuando uso IA para preparar material de práctica, quito todo lo que pueda identificar al estudiante.</p>
    `,
  ppKeep: `
      <h2>Cuánto tiempo la guardo</h2>
      <table>
        <thead><tr><th scope="col">Información</th><th scope="col">Tiempo</th></tr></thead>
        <tbody>
          <tr><td>Consultas que no terminan en sesiones</td><td>12 meses</td></tr>
          <tr><td>Notas de las sesiones</td><td>2 años después de la última sesión</td></tr>
          <tr><td>Registros de pagos e impuestos</td><td>7 años</td></tr>
          <tr><td>Datos de analítica</td><td>14 meses</td></tr>
          <tr><td>Registros del servidor</td><td>30 días</td></tr>
        </tbody>
      </table>
    `,
  ppProtect: `
      <h2>Cómo la protejo</h2>
      <p>Todas las páginas usan HTTPS (con HSTS). Solo yo tengo acceso a tu información, y elegí mis proveedores por su seguridad. Ningún sistema es perfectamente seguro; si alguna vez una filtración afecta tu información, te avisaré, como exige la ley.</p>
    `,
  ppRights: `
      <h2>Tus opciones y solicitudes</h2>
      <p>Escríbeme para:</p>
      <ul>
        <li>ver la información que tengo sobre ti;</li>
        <li>corregirla;</li>
        <li>borrarla (salvo los registros que debo guardar por impuestos);</li>
        <li>dejar de recibir mensajes que no tengan que ver con tus sesiones.</li>
      </ul>
      <p>Te respondo en un plazo de 30 días, y puede que antes te pida confirmar quién eres. Hacer una solicitud nunca cambia el precio ni la calidad de tus sesiones.</p>
    `,
  ppLinks: `
      <h2>Enlaces a otros sitios</h2>
      <p>Este sitio enlaza a WhatsApp, LinkedIn y Google. En sus sitios se aplican sus propias políticas de privacidad.</p>
    `,
  ppChanges: `
      <h2>Cambios en esta política</h2>
      <p>Cuando actualizo esta política, cambio la fecha de "Última actualización". Si el cambio es importante, como un nuevo tipo de información o un nuevo proveedor, también lo anuncio en la página principal durante 30 días.</p>
    `,
  ppLang: `
      <h2>Idioma</h2>
      <p>Esta política está en inglés y en español, y las dos versiones dicen lo mismo. Si alguna vez no coinciden, prevalece la versión en inglés.</p>
    `,
  ppContact: `
      <p><strong>Preguntas o solicitudes</strong></p>
      <p>Jose Alexis Diaz, Jose Diaz Tutoring</p>
      <p><a href="mailto:jose@josediaztutoring.com">jose@josediaztutoring.com</a></p>
    `,

  // --- Términos del servicio ---
  tosTitle: "Términos del servicio | Jose Diaz Tutoring",
  tosDesc: "Términos de las tutorías con Jose Diaz Tutoring: pagos, cancelación con 24 horas de aviso, reembolsos de planes, integridad académica y menores.",
  tosH1: "Términos del servicio",
  tosSummary: `
      <h2 id="summary-title">En resumen</h2>
      <ul>
        <li>Cancela o cambia tu sesión con al menos 24 horas de aviso, sin costo.</li>
        <li>Te ayudo a entender la materia. No hago trabajos que lleven nota.</li>
        <li>Las sesiones prepagadas que no hayas usado se pueden reembolsar.</li>
        <li>Estudiantes nuevos: si tu primera sesión no vale la pena, no la pagas.</li>
      </ul>
    `,
  tosAbout: `
      <h2>Sobre el servicio</h2>
      <p>Jose Diaz Tutoring ofrece tutorías individuales y en grupos pequeños de matemáticas, física e ingeniería: en línea desde cualquier lugar, y en persona en Broward y Miami-Dade, en inglés o en español. La llamada de introducción gratis de 20 minutos no te compromete a nada. Al reservar una sesión, aceptas estos términos.</p>
    `,
  tosIndependent: `
      <h2>Un servicio independiente</h2>
      <p>Jose Diaz Tutoring es un servicio de tutorías independiente. No tiene relación con ninguna escuela, <i lang="en">college</i> ni universidad mencionada en este sitio, ni cuenta con su aval; sus nombres se usan solo para describir los cursos en los que doy tutorías.</p>
      <p>AP y SAT son marcas registradas del College Board. ACT es una marca registrada de su titular. MCAT es una marca registrada de la AAMC. Ninguno de ellos tiene relación con este sitio ni lo avala.</p>
    `,
  tosRates: `
      <h2>Tarifas y pagos</h2>
      <ul>
        <li>Las tarifas actuales están en la página principal y pueden cambiar en cualquier momento. Se aplica la tarifa vigente cuando reservas o pagas.</li>
        <li>Las sesiones sueltas se pagan antes de la sesión. Los planes y los repasos grupales se pagan completos por adelantado.</li>
        <li>Acepto Zelle, tarjeta mediante un enlace de pago y efectivo en las sesiones presenciales.</li>
        <li>Un cambio de tarifas nunca afecta las sesiones ni los planes que ya pagaste.</li>
      </ul>
    `,
  tosCancel: `
      <h2>Cancelaciones y cambios de horario</h2>
      <ul>
        <li>Cancela o cambia tu sesión con al menos 24 horas de aviso, sin costo.</li>
        <li>Las cancelaciones con menos de 24 horas de aviso y las sesiones a las que no te conectes o no llegues se cobran completas.</li>
        <li>Si llegas tarde, la sesión termina a la hora prevista.</li>
        <li>Si soy yo quien cancela, tú eliges: cambiar la sesión de día o recibir el reembolso completo de esa sesión.</li>
      </ul>
    `,
  tosPlans: `
      <h2>Planes y reembolsos</h2>
      <p>Garantía de la primera sesión: si eres estudiante nuevo y tu primera sesión individual no valió la pena para ti, avísame en las 24 horas siguientes y te devuelvo el pago completo, sin necesidad de explicar por qué. Una por familia. Si compraste un plan, te devuelvo el plan completo.</p>
      <ul>
        <li>Planes mensuales: las sesiones que no uses pasan al mes siguiente y luego vencen. Los planes semestrales son válidos durante el semestre en curso.</li>
        <li>Puedes pedir el reembolso de las sesiones que no hayas usado en cualquier momento antes de que venza el plan. Las sesiones que ya usaste se cobran a la tarifa normal de sesión suelta vigente cuando compraste el plan, y te devuelvo el resto.</li>
        <li>Las sesiones que no uses antes de que venza el plan no se reembolsan.</li>
      </ul>
    `,
  tosOffers: `
      <h2>Ofertas para estudiantes nuevos</h2>
      <p>A veces ofrezco un descuento a los estudiantes nuevos. Cada oferta muestra sus condiciones y su fecha límite en la página donde aparece. Solo aplica a las reservas hechas hasta esa fecha y a las sesiones que indica, y no se combina con otras ofertas. Después de esas sesiones, se aplican los precios normales. Las ofertas no cambian la garantía de la primera sesión.</p>
    `,
  tosGroup: `
      <h2>Repasos grupales para exámenes</h2>
      <ul>
        <li>Los repasos son en grupos pequeños y se pagan por adelantado.</li>
        <li>Si cancelas tu lugar con al menos 24 horas de aviso, te devuelvo el pago completo.</li>
        <li>Si 24 horas antes del repaso no hay suficientes estudiantes confirmados, lo cambio de fecha o le devuelvo el pago completo a todos.</li>
      </ul>
    `,
  tosIntegrity: `
      <h2>Integridad académica</h2>
      <p>Ayudo a los estudiantes a entender la materia y a aprender a resolverla por su cuenta. No:</p>
      <ul>
        <li>hago tareas, laboratorios ni proyectos que lleven nota;</li>
        <li>hago pruebas, exámenes ni <i lang="en">quizzes</i>, ni ayudo durante ellos;</li>
        <li>escribo nada que se vaya a entregar para una nota.</li>
      </ul>
      <p>Con gusto te ayudo a prepararte para todo eso, a revisar tu trabajo después de que lo califiquen y a practicar con problemas parecidos. Si me piden hacer trabajos con nota, puedo terminar el servicio; en ese caso, las sesiones prepagadas que no hayas usado se reembolsan como explico en <a href="#planes-y-reembolsos">Planes y reembolsos</a>.</p>
      <p>La IA es una herramienta que enseño a usar bien. Te explica cualquier tema a las 2 de la mañana. Pero no puede hacer el examen por ti.</p>
    `,
  tosGrades: `
      <h2>No garantizo notas</h2>
      <p>Llego a cada sesión preparado y doy lo mejor de mí. Pero las notas también dependen de la asistencia, la práctica y el propio curso, así que no puedo garantizar una nota ni un puntaje específico. Mi lema, "Mi meta no es enseñarte. Es que aprendas.", describe mi compromiso, no un resultado prometido.</p>
    `,
  tosMinors: `
      <h2>Estudiantes menores de 18 años</h2>
      <ul>
        <li>El padre, la madre o el tutor legal acepta estos términos en nombre del estudiante y se hace cargo del pago.</li>
        <li>En las sesiones presenciales, el padre, la madre, el tutor legal o un adulto de su confianza debe estar en casa durante la sesión, o nos vemos en un lugar público, como una biblioteca.</li>
        <li>Los padres pueden acompañar cualquier sesión en línea.</li>
      </ul>
    `,
  tosRecording: `
      <h2>Grabación de sesiones</h2>
      <p>Las sesiones no se graban. Solo grabo una sesión si todos los que participan están de acuerdo antes, y si el estudiante es menor de 18 años, también uno de sus padres. La ley de Florida exige el consentimiento de todos para grabar una conversación.</p>
    `,
  tosMessages: `
      <h2>Mensajes sobre tus sesiones</h2>
      <p>Al reservar, aceptas recibir mensajes sobre tus sesiones, como confirmaciones, recordatorios y cambios de horario, por correo o WhatsApp. Estos mensajes no son publicidad.</p>
    `,
  tosMaterials: `
      <h2>Materiales</h2>
      <p>Las hojas de ejercicios, las soluciones y los apuntes que te doy son para tu estudio personal. Por favor, no los revendas ni los publiques.</p>
    `,
  tosFreeResources: `
      <h2>Recursos gratuitos y fechas de exámenes</h2>
      <p>El calendario de exámenes, el verificador de notas y las demás guías gratuitas de este sitio son para planificar e informarte en general. Reviso las fechas en las fuentes oficiales, pero las escuelas, los distritos, el Departamento de Educación de Florida, College Board, ACT, la AAMC y las universidades pueden cambiar fechas, plazos y requisitos en cualquier momento. El calendario de tu escuela y las fuentes oficiales siempre tienen prioridad. Jose Diaz Tutoring no se hace responsable de plazos perdidos, cargos u otras consecuencias por usar estos recursos. El verificador de notas es una estimación; solo tu escuela puede confirmar que cumples un requisito. "Resumir con Claude" abre un servicio de IA de terceros cuyas respuestas pueden tener errores.</p>
    `,
  tosEnding: `
      <h2>Fin del servicio</h2>
      <p>Cualquiera de los dos puede terminar el servicio en cualquier momento. Las sesiones prepagadas que no hayas usado se reembolsan como explico en <a href="#planes-y-reembolsos">Planes y reembolsos</a>.</p>
    `,
  tosLiability: `
      <h2>Límite de responsabilidad</h2>
      <p>Las tutorías son un apoyo educativo. En la medida en que la ley lo permita, mi responsabilidad total por cualquier reclamo sobre mis servicios se limita a lo que pagaste por las sesiones en cuestión. No garantizo resultados académicos específicos.</p>
    `,
  tosDisputes: `
      <h2>Desacuerdos y ley aplicable</h2>
      <p>Si algo sale mal, escríbeme primero y buscamos una solución directamente. Estos términos se rigen por las leyes de Florida.</p>
    `,
  tosChanges: `
      <h2>Cambios e idioma</h2>
      <p>Puedo actualizar estos términos; la fecha de "Última actualización" indica cuándo. Los cambios no afectan las sesiones que ya pagaste. Estos términos están en inglés y en español; si alguna vez no coinciden, prevalece la versión en inglés.</p>
    `,
  tosContact: `
      <p><strong>Preguntas sobre estos términos</strong></p>
      <p><a href="mailto:jose@josediaztutoring.com">jose@josediaztutoring.com</a></p>
    `,

  // --- Declaración de accesibilidad ---
  accTitle: "Declaración de accesibilidad | Jose Diaz Tutoring",
  accDesc: "Cómo josediaztutoring.com busca cumplir las WCAG 2.2, nivel AA: lo que he hecho, las limitaciones conocidas y cómo pedir ayuda.",
  accCrumb: "Accesibilidad",
  accH1: "Declaración de accesibilidad",
  accLead: "Quiero que todo el mundo pueda usar este sitio, incluidas las personas que usan un lector de pantalla, el teclado, un magnificador u otra tecnología de apoyo.",
  accGoal: `
      <h2>Mi objetivo</h2>
      <p>Este sitio busca cumplir las Pautas de Accesibilidad para el Contenido Web (WCAG) 2.2, nivel AA. Lo reviso con herramientas automáticas y a mano, y corrijo los problemas a medida que los encuentro.</p>
    `,
  accDone: `
      <h2>Lo que he hecho</h2>
      <ul>
        <li>Títulos y estructura claros en inglés y en español, cada página marcada con su idioma.</li>
        <li>Navegación completa con el teclado, con un contorno de foco visible y un enlace para "Saltar al contenido".</li>
        <li>Descripciones de texto para las imágenes, incluido el problema de física resuelto al inicio de la página principal.</li>
        <li>Contraste de colores que cumple el nivel AA.</li>
        <li>Una animación que se detiene si tu dispositivo está configurado para reducir el movimiento.</li>
        <li>Texto que se puede ampliar al 200 % sin que se rompa el diseño.</li>
        <li>Botones y enlaces lo bastante grandes para tocarlos con el dedo.</li>
        <li>Campos del formulario con etiquetas visibles y mensajes de error que explican cómo corregir el problema.</li>
      </ul>
    `,
  accLimits: `
      <h2>Limitaciones conocidas</h2>
      <ul>
        <li>Las páginas de otras empresas, como WhatsApp, LinkedIn y Google, no dependen de mí.</li>
      </ul>
    `,
  accHelp: `
      <h2>¿Necesitas ayuda?</h2>
      <p>Si alguna parte del sitio no te funciona, o necesitas el contenido en otro formato, escríbeme. Dime en qué página y qué pasó, y te respondo en un plazo de 2 días hábiles.</p>
    `,
  accContact: `
      <p><a href="mailto:jose@josediaztutoring.com">jose@josediaztutoring.com</a></p>
      <p><a href="tel:+17868329107">786-832-9107</a> (llamada o WhatsApp)</p>
    `,

  // ---- exam calendar (pages/exams/hub.html, pages/exams/algebra-1-eoc.html) ----
  // {{x:…}} tokens are filled by the server from the exam data: keep them exactly as in the English source.
  exmTm: "SAT, AP y PSAT/NMSQT son marcas registradas de College Board. ACT es marca registrada de ACT Education Corp. MCAT es marca registrada de la AAMC. Ninguna está afiliada a este sitio. Confirma siempre las fechas en la fuente oficial que aparece en cada una.",

  // hub: /es/examenes/
  exTitle: "Calendario de exámenes de Florida {{x:year}} | Jose Diaz Tutoring",
  exDesc: "Fechas de exámenes en Florida {{x:year}}: EOC de Álgebra 1 y Geometría, SAT, ACT, AP y finales universitarios. Elige el grado y mira qué importa.",
  exCrumb: "Calendario de exámenes",
  exH1: "Calendario de exámenes de Florida, {{x:year}}",
  exLede: "Todas las fechas y plazos de los exámenes en los que ayudo, desde el EOC de Álgebra 1 hasta los finales universitarios y el MCAT. Cada fecha enlaza a su fuente oficial, y las que ya pasaron desaparecen solas.",
  exChecked: "Fechas revisadas el",
  exSources: "Fuentes: FDOE, College Board, ACT, la AAMC y la oficina de registro de cada universidad",
  exFinderH: "¿Quién tiene examen este año?",
  exFinderP: "Elige el grado y verás solo los exámenes que le tocan, por qué importan y qué hacer ahora.",
  exGradeLabel: "Grado",
  exGraphH: "El año escolar de un vistazo",
  exGraphP: "Toca una marca para ver su fecha y plazos.",
  exLegend: `
      <span><i class="lg-dot"></i>Día de examen</span>
      <span><i class="lg-bar"></i>Período de exámenes o semana de finales</span>
      <span><i class="lg-soft"></i>Examen en horario escolar (lo elige tu distrito)</span>
    `,
  exNextH: "Lo que viene",
  exFilterLabel: "Filtro",
  exPromo: `
        <h2>¿Tu hijo ya cumplió el requisito de Álgebra 1?</h2>
        <p>El EOC no es el único camino. Una nota del SAT, ACT, PSAT o del EOC de Geometría también cuenta. Escribe la nota, mira dónde queda y cuáles son las próximas fechas para intentarlo.</p>
        <p class="promo-cta"><a class="btn btn-primary" href="/es/examenes/eoc-algebra-1/#checker">Revisar una nota</a></p>
      `,

  // Exam guides (pages/exams/guide.html): interface text and default headings. The guides' own text (EN + ES) is
  // in data/exams/guides/<id>.json; a guide file may override the headings.
  egShortH: "En resumen",
  egClaudeBtn: "Resumir con Claude",
  egClaudeP: "Abre Claude en otra pestaña con los datos clave de esta página para que preguntes por tu caso. Puede que tengas que iniciar sesión.",
  egGlanceH: "Lo básico",
  egChkTest: "Examen", egChkScore: "Nota", egChkBtn: "Revisar nota",
  egBrkH: "Dónde se pierden puntos",
  egLinksH: "Práctica oficial gratis",
  egFaqH: "Preguntas de los padres",
  egSrcH: "Fuentes, revisadas el",

  // --- booking page (/es/reservar/, from pages/book.html) ---
  bkTitle: "Agenda tu llamada gratis de 20 minutos | Jose Diaz Tutoring",
  bkDesc: "Elige un horario para una llamada gratis de 20 minutos sobre tutorías de matemáticas, física o ingeniería. En línea, en español o inglés.",
  bkH1: "Agenda tu llamada gratis de 20 minutos",
  bkLede: "Elige el horario que mejor te quede. Hablamos del curso, de dónde estás atascado y de cómo te ayudaría. Sin costo ni compromiso.",
  bkCalH: "Elige un día y una hora",
  bkFallback: '¿No cargó el calendario? <a href="https://cal.com/josediaztutoring/20min-es" target="_blank" rel="noopener">Ábrelo en Cal.com</a>.',
  bkAlt: '<strong>¿Prefieres escribirme primero?</strong> <a href="/#contact">Envíame un mensaje</a> o escríbeme por <a class="wa-link" href="{{cfg:wa}}" target="_blank" rel="noopener" data-loc="book">WhatsApp</a>.',

  // --- college hub (/es/universidad/, from pages/college.html) ---
  chTitle: "Tutor universitario de matemáticas, física e ingeniería",
  chDesc: "Tutorías universitarias para FIU, FAU, MDC, Broward College, UM y NSU: cálculo, ecuaciones diferenciales, física e ingeniería, en línea o en persona.",
  chCrumb: "Universidad",
  chH1: "Tutorías universitarias",
  chLede: "Cursos de matemáticas, física e ingeniería en FIU, FAU, MDC, Broward College, UM y NSU, en línea o en persona en Broward y Miami-Dade.",
  chCoursesH: "Cursos que enseño",
  chPhysH: "Física",
  chPhysP: "Física I y II, con álgebra o con cálculo",
  chPhysLink: 'Encuentra tu curso de física <span aria-hidden="true">→</span>',
  chMathH: "Matemáticas",
  chMathP: "College Algebra, Precálculo, Cálculo I–III, Ecuaciones Diferenciales",
  chMathLink: 'Encuentra tu curso de cálculo <span aria-hidden="true">→</span>',
  chEngH: "Ingeniería",
  chEngP: "Circuitos Eléctricos I–II, Lógica Digital, Programación en C/C++/Python, Microcontroladores y Sistemas Embebidos",
  chBook: "Agenda una llamada gratis",
  chRates: "Ver precios",

  // --- college physics (/es/universidad/fisica/, from pages/college-physics.html) ---
  cpTitle: "Tutor de física universitaria | PHY 2048, PHY 2053",
  cpDesc: "Encuentra tu curso de física en FIU, FAU, MDC, Broward College, UM o NSU: qué cubre, el laboratorio, los prerrequisitos y herramientas gratis.",
  cpCrumb: "Física",
  cpH1: "Encuentra tu curso de física",
  cpLede: "La misma física, con distintos códigos. Elige tu universidad o escribe el código de tu curso para ver qué cubre y a qué te lleva.",
  cpTracksH: "Dos caminos en la física universitaria",
  cpWhich: "¿No sabes en cuál estás? Si en tu clase usan derivadas e integrales, estás en física con cálculo. Si solo necesitas álgebra y trigonometría, estás en física con álgebra.",
  cpAlgH: "Física con álgebra", cpAlgWho: "Biología, pre-med, carreras de salud",
  cpCalcH: "Física con cálculo", cpCalcWho: "Ingeniería, física, química",
  cpP1: "Física I", cpP2: "Física II", cpP1m: "Física I · mecánica", cpP2e: "Física II · electricidad y magnetismo",
  cpSee: 'Ver tu curso <span aria-hidden="true">↓</span>',
  cpAlgNextH: "Después: el MCAT", cpAlgNext: "La física es una de las ciencias que evalúa el examen de ingreso a Medicina.",
  cpCalcNextH: "Después: Circuitos I", cpCalcNext: "En ingeniería necesitas Física II antes de tu primer curso de circuitos.",
  cpHand: "Física I es la mitad difícil", cpHand2: "planifica tu ayuda aquí",
  cpHandSrc: "Datos públicos de notas de FIU, 2022–2025: Física I promedia 2.39 (con cálculo) y 2.50 (con álgebra); Física II, 3.09 y 3.10.",
  cpCalcQ: "¿También necesitas ayuda con Cálculo I o II?",
  cpCalcLink: 'Encuentra tu curso de cálculo <span aria-hidden="true">→</span>',
  cpFindH: "Encuentra tu curso",
  cpPick: "Elige tu universidad:",
  cpOrType: "O escribe el código de tu curso:",
  cpEmpty: "Elige tu universidad arriba o escribe un código como PHY 2048 o PHY 221.",
  cpLegend: "Los temas en azul abren una herramienta gratis para esa unidad.",
  cpBrowseH: "Cursos por universidad",
  cpNoticeH: "Confírmalo con tu syllabus",
  cpNotice: 'Códigos y contenidos revisados el <time class="cp-checked" datetime="{{cp:checkedIso}}">{{cp:checked}}</time> en el catálogo de cada universidad. Pueden cambiar, así que confírmalos con tu syllabus.',
  cpReport: "¿Viste un cambio? Avísame y lo corrijo:",
  cpIndep: "Servicio independiente de tutorías. Sin afiliación con las instituciones mencionadas en este sitio.",
  cpCtaH: "¿Quieres ayuda con tu curso de física?",
  cpCtaBook: "Agenda una llamada gratis de 20 minutos",
  cpCtaWa: "O escríbeme por WhatsApp",
  // course cards, track steps, "Cursos por universidad" and the finder's messages (rendered by scripts/build.js from
  // data/courses/physics.json; English in COURSE_UI there). {x} = filled in by the build or the finder script.
  cpUi: {
    lab: "+ laboratorio {code}", labIncluded: "Laboratorio incluido",
    year: "Año típico", prereq: "Antes de este curso", who: "Quién lo toma", credits: "Créditos",
    creditsLab: "{n} + {lab} de laboratorio", creditsIncluded: "{n}, laboratorio incluido", creditsOnly: "{n}",
    covers: "Qué cubre", some: "· algunas secciones",
    older: "Basado en una descripción más antigua del catálogo. Confírmalo con tu syllabus.",
    source: "Fuente", sourceLabel: "Fuente de {code} en {school} (se abre en otra pestaña)",
    help: "Ayuda con {code}",
    helpNote: "Llamada gratis de 20 min. Trae tu syllabus.", wa: "o escríbeme por WhatsApp",
    waMsg: "Hola Jose, estoy en {code} en {school} y quiero ayuda.",
    count1: "1 curso {where}", countN: "{n} cursos {where}", at: "en {school}", matching: "para “{q}”", ofGroup: "· {group}",
    none: "Ningún curso coincide con “{q}”. Prueba solo el número (por ejemplo, {ex}) o elige tu universidad.",
    showAll: "Ver todos los cursos de {school}",
  },

  // --- shared college sections (pages/college-parts.html; the subject pages put them in) ---
  clAboutH: "Con quién vas a trabajar",
  clAbout: "Soy Jose Diaz, ingeniero. Estudié ingeniería en la CUJAE (Universidad Tecnológica de La Habana) y me gradué 5.º de una clase que empezó con 150 estudiantes. Fui alumno ayudante de matemáticas y física desde segundo año, y doy tutorías en EE. UU. desde 2016. {{about:last}}",
  clRatesH: "Precios",
  clRatesLink: 'Ver precios y planes <span aria-hidden="true">→</span>',

  // --- college calculus (/es/universidad/calculo/, from pages/college-calculus.html; also uses cpUi and some cp* keys) ---
  cxTitle: "Tutor de cálculo universitario | MAC 2311, MAC 2312",
  cxDesc: "Encuentra tu curso de precálculo o cálculo en FIU, FAU, MDC, Broward College, UM o NSU: qué cubre, los prerrequisitos y cómo recibir ayuda.",
  cxAboutLast: "Llevo más de 15 años en electrónica y firmware, en equipos médicos y aeroespaciales, así que las matemáticas de tu curso son matemáticas que he usado en el trabajo.",
  cxRatesLede: "Las matemáticas universitarias se cobran con la tarifa universitaria. Antes de los exámenes, un repaso en grupo para tu sección (de 3 a 5 estudiantes, 2 horas) sale más barato por estudiante, y un plan por semestre sale más barato por hora que las sesiones sueltas.",
  cxCrumb: "Cálculo",
  cxH1: "Encuentra tu curso de cálculo",
  cxLede: "Precálculo, Cálculo I y Cálculo II en seis universidades del sur de Florida. Elige tu universidad o escribe tu código para ver qué cubre tu curso y a qué te lleva.",
  cxTracksH: "Dos caminos hacia el cálculo",
  cxWhich: "¿Todavía no estás en Cálculo I? El precálculo se toma de una de dos formas: dos cursos (álgebra y luego trigonometría) o uno solo, más rápido. Los dos llevan al mismo Cálculo I.",
  cxSplitH: "Precálculo en dos cursos", cxCombH: "Precálculo en un solo curso", cxCalcH: "Cálculo",
  cxStepPrealg: "Precálculo: álgebra", cxStepTrig: "Trigonometría", cxStepComb: "Álgebra + trigonometría",
  cxStepC1: "Cálculo I", cxStepC2: "Cálculo II",
  cxThenCalc: 'Después, Cálculo I <span aria-hidden="true">↓</span>',
  cxCalcNextH: "Después: Cálculo III, Ecuaciones Diferenciales y física con cálculo",
  cxPhysLink: 'Encuentra tu curso de física <span aria-hidden="true">→</span>',
  cxHand: "Cálculo I es la puerta de ingeniería", cxHand2: "en FIU y FAU",
  cxHandSrc: "FIU: los estudiantes de ingeniería y computación que no entran directo a Cálculo I declaran su carrera después de aprobarlo. FAU: C o más en dos intentos como máximo. Datos de notas de FIU, 2022–2025: Cálculo I promedia 2.61 de GPA y Cálculo II, 2.68.",
  cxEmpty: "Elige tu universidad arriba, o escribe un código como MAC 2311 o MTH 161.",
  cxLoseH: "Dónde se pierden puntos en cálculo",
  cxLoseLede: "En los datos públicos de notas de FIU (2022–2025), Cálculo I (MAC 2311) promedia 2.61 de GPA, y el 40% de los estudiantes con nota saca C o menos. Cálculo II (MAC 2312) promedia 2.68, con un 38%, y Cálculo II para ingeniería (MAC 2282), 2.56, con un 47%. Los retiros no cuentan, así que la cifra real es mayor.",
  cxLoseSrc: 'Fuente: <a href="https://www.statsforgood.com/" target="_blank" rel="noopener">Stats For Good</a>, a partir del <span lang="en">Course Performance Dashboard</span> público de FIU.',
  cxBridge: "La mayoría de esos puntos se pierden en unas pocas ideas que parecen lógicas y no lo son. La investigación en enseñanza de las matemáticas las documenta desde hace décadas:",
  cxCostLbl: "Dónde cuesta puntos:", cxSrcLbl: "Fuente:",
  cxT1: "El límite es el valor al que la función nunca llega.",
  cxTrue1: "El límite habla de a qué se acerca f(x) cuando x se acerca a a. La función puede tomar ese valor, saltárselo o no estar definida en a: f(a) y el límite son preguntas distintas.",
  cxCost1: "Límites y continuidad, el primer examen de Cálculo I.",
  cxT2: "La gráfica de la derivada se parece a la de la función.",
  cxTrue2: "f′ grafica la pendiente de f, no su altura. Donde f tiene un máximo, f′ vale cero; donde f sube, f′ es positiva, aunque f sea negativa.",
  cxCost2: "Trazado de curvas y todas las preguntas de emparejar gráficas.",
  cxL2: "La misma idea: de posición a velocidad", cxL2Href: "/es/recursos/laboratorio-de-graficas-de-movimiento/",
  cxT3: "La derivada de sin(3x) es cos(3x).",
  cxTrue3: "Regla de la cadena: la derivada de afuera por la derivada de adentro, así que es 3 cos(3x). También está escondida en la derivación implícita, las razones relacionadas y la sustitución u.",
  cxCost3: "Todas las derivadas después de las primeras semanas, y la sustitución u en Cálculo II.",
  cxT4: "Primero sustituyo los números y después derivo.",
  cxTrue4: "Primero se deriva la relación con respecto al tiempo y después se sustituyen los valores de ese momento. Si sustituyes primero, lo que cambia se vuelve constante y su razón de cambio, cero.",
  cxCost4: "Problemas de razones relacionadas en los exámenes de Cálculo I.",
  cxL4: "Resuelto abajo",
  cxT5: "Si los términos tienden a cero, la serie da un número.",
  cxTrue5: "Que los términos tiendan a cero es necesario, pero no basta: 1 + 1/2 + 1/3 + 1/4 + … crece sin límite. Una serie converge cuando sus sumas parciales se acercan a un valor.",
  cxCost5: "La unidad de series de Cálculo II.",
  cxLoseEnd: "Nada de esto significa que eres malo en matemáticas. Son ideas comunes, y se corrigen nombrándolas y poniéndolas a prueba con problemas, no releyendo el capítulo. Así es como trabajo.",
  cxExH: "Un problema de Cálculo I, resuelto como lo enseño",
  cxExProblem: "Una escalera de 10 pies está apoyada en una pared. La base se aleja de la pared a 2 pies/s. ¿A qué velocidad baja la parte de arriba cuando la base está a 6 pies de la pared?",
  cxN1: "← se cumple en todo momento, así que esto es lo que se deriva",
  cxN2: "← regla de la cadena: x e y dependen de t",
  cxS3: "Ahora, ese momento: x = 6, entonces y = √(100 − 36) = 8, con dx/dt = 2",
  cxN3: "← se sustituye solo ahora",
  cxAns: "dy/dt = −1.5 pies/s", cxAnsW: "170",
  cxN5: "← el signo menos significa que y disminuye: la parte de arriba baja a 1.5 pies/s",
  cxExCourse: "Razones relacionadas: un tema clásico de Cálculo I",
  cxExAfter: "En una sesión nos detendríamos en el paso 1 a preguntar qué se mantiene fijo (la escalera) y qué cambia (x e y), y lo dibujaríamos antes de escribir nada. Plantear la ecuación correcta es lo difícil; el cálculo después es corto.",
  cxToolsH: "Herramientas gratis de precálculo y cálculo",
  cxToolsLede: "Gratis, sin registrarte, en inglés y español.",
  cxTool1T: "Laboratorio de trigonometría", cxTool1C: "Precálculo y trigonometría", cxTool1Href: "/es/recursos/laboratorio-de-trigonometria/",
  cxTool1D: "Mueve el ángulo por el círculo unitario y mira cómo cambian el seno, el coseno y la tangente, con ángulos de referencia y problemas de práctica.",
  cxTool2T: "Laboratorio de gráficas de movimiento", cxTool2C: "Cálculo I",
  cxTool2D: "La derivada y la integral vistas en el movimiento: la pendiente de la posición es la velocidad, y el área bajo la velocidad es el desplazamiento.",
  cxToolsAll: 'Todos los recursos <span aria-hidden="true">→</span>',
  cxApH: "¿Estás en AP Calculus o AP Precalculus?",
  cxAp: "AP Calculus AB cubre más o menos lo mismo que Cálculo I, y AP Calculus BC cubre Cálculo I y II. En 2026, el 35% de los estudiantes de AP Calculus AB, el 18% de Calculus BC y el 18% de AP Precalculus sacaron menos de 3. Cómo cuenta tu nota para créditos universitarios depende de la universidad, así que revisa su tabla de créditos AP.",
  cxApSrc: 'Fuente: <a href="https://apstudents.collegeboard.org/about-ap-scores/score-distributions" target="_blank" rel="noopener">College Board, distribución de notas AP 2026</a>',
  cxApLink: 'Ver las fechas de los exámenes AP <span aria-hidden="true">→</span>',
  cxQ1: "¿MAC 1147, o MAC 1140 y MAC 1114?",
  cxA1: "Es el mismo contenido. MAC 1147 lo cubre en un semestre (4 o 5 créditos, según la universidad); la ruta de dos cursos le da un semestre completo al álgebra y otro a la trigonometría. Elige MAC 1147 si tienes buena base de álgebra y ya viste trigonometría. En FAU, MAC 1147 es la única opción; en Broward College pide B en College Algebra.",
  cxQ2: "Estoy en ingeniería. ¿Mi cálculo es distinto?",
  cxA2: "Puede ser. En FIU puedes estar en Cálculo I y II para ingeniería (MAC 2281 y MAC 2282), y en UM en MTH 151, Cálculo I para ingenieros. Es el mismo cálculo con aplicaciones de ingeniería; el buscador de cursos de arriba muestra qué cubre cada uno.",
  cxQ3: "¿Me puedes ayudar con la tarea en línea?",
  cxA3: "Te ayudo a aprender a resolver problemas como los que te asignan, paso a paso, para que los hagas tú. No hago trabajos con nota por los estudiantes: tareas, quizzes ni exámenes.",
  cxQ4: "¿Podemos trabajar en español?",
  cxA4: "Sí. Podemos trabajar en español, en inglés o en los dos. Te explico en el idioma que mejor te funcione y practicamos la redacción en inglés exacta que usa tu examen.",
  cxQ5: "¿En línea o en persona?",
  cxA5: "En línea desde cualquier lugar, o en persona en Broward y Miami-Dade.",
  cxQ6: "¿Cuándo debo empezar?",
  cxA6: "Antes del primer examen, idealmente en las primeras semanas del semestre; en Cálculo II, antes de la unidad de series. Si el examen está cerca, una sesión enfocada o un repaso en grupo para tu sección también ayuda.",
  cxQ7: "¿Y la inteligencia artificial?",
  cxA7: "La IA te explica cualquier tema a las 2 de la mañana. Pero no puede hacer el examen por ti. Te enseño a usarla bien: para comprobar tu razonamiento, no para reemplazarlo.",
  cxQ8: "¿La primera sesión tiene riesgo?",
  cxA8: "La llamada de introducción de 20 minutos es gratis. Y si tu primera sesión no vale la pena, no la pagas (estudiantes nuevos, uno por familia; avísame en las 24 horas siguientes).",
  cxCtaH: "¿Quieres ayuda con tu curso de cálculo?",

  // Google Ads landing page (/es/tutor/; pages/tutor.html + pages/tutor-parts.html). The hero copy, the "why"
  // heading, the WhatsApp text and all offer text come from the ads config (data/ads/ads-config.json), not from here.
  tuAnHour: "la hora",
  tuWho: "Ingeniero con más de 15 años de experiencia · Tutor desde 2016",
  tuReviews: "Mira mis reseñas en Google",
  tuCta: "Agenda tu llamada gratis de 20 minutos",
  tuNote: 'Gratis y sin compromiso. ¿Prefieres escribir? <a class="wa-link" href="{{ad:wa}}" target="_blank" rel="noopener" data-loc="ad_hero">Escríbeme por WhatsApp</a>.',
  tuChipOnline: "En línea entre semana por la noche",
  tuChipInPerson: "En persona los fines de semana",
  tuChipLang: "En español o inglés",
  tuChipParents: "Te informo en español o inglés",
  tuSchoolsCollege: "Para estudiantes de FIU, FAU, MDC, Broward College, UM y NSU.",
  tuSchoolsHs: "Para estudiantes de Miami-Dade y Broward, y en línea en todo EE. UU.",
  tuStatCalculus: "de los estudiantes de Cálculo I en FIU termina con C o menos.",
  tuStatPhysics: "de los estudiantes de Física I (PHY 2048) en FIU termina con C o menos.",
  tuSource: "Fuente ¹",
  tuStatEng: "años diseñando los circuitos y el firmware que enseñan estos cursos.",
  tuStatHs: "años como ingeniero, usando las matemáticas que tu hijo aprende ahora.",
  tuBenCourseT: "Según tu curso",
  tuBenCourse: "Tu syllabus, los exámenes de tu profesor, tus fechas. Nada de clases genéricas.",
  tuBenWhyT: "Entiendes por qué funciona",
  tuBenWhyCalculus: "Uso el cálculo como ingeniero, así que cada paso tiene una razón. Eso es lo que aguanta el día del examen.",
  tuBenWhyPhysics: "Uso la física como ingeniero, así que cada paso tiene una razón. Eso es lo que aguanta el día del examen.",
  tuBenWhyEngineering: "Lo aprendes como se usa en el trabajo: componentes reales, depuración real, decisiones reales.",
  tuBenTimeT: "Horarios pensados para estudiantes",
  tuBenTime: "En línea entre semana por la noche. En persona los fines de semana en Broward y Miami-Dade.",
  tuBenHsPlanT: "Un plan para tu hijo",
  tuBenHsPlan: "Según su clase, los exámenes de su maestro y las fechas que importan: exámenes de unidad, EOC, AP.",
  tuBenHsWhyT: "Lo entiende, no lo memoriza",
  tuBenHsWhy: "Aprende por qué funciona cada paso, y eso aguanta el día del examen.",
  tuBenHsNoteT: "Siempre sabes cómo va",
  tuBenHsNote: "Después de cada sesión te mando un resumen corto, en español o en inglés.",
  tuWorkH: "Así enseño",
  tuLeadLadder: "Primero, qué se mantiene fijo. Un dibujo. Después, el cálculo es corto.",
  tuQLadder: "Una escalera de 10 pies está apoyada en una pared. La base se aleja a 2 pies/s. ¿A qué velocidad baja la parte de arriba cuando la base está a 6 pies?",
  tuNLadder: "← el largo de la escalera no cambia",
  tuFtS: "pies/s",
  tuLeadProjectile: "Separa el movimiento en dos. Las direcciones solo comparten el tiempo.",
  tuQProjectile: "Una pelota sale rodando de un acantilado de 20 m a 12 m/s. ¿A qué distancia de la base cae? (g = 9.8 m/s²)",
  tuNProjectile: "← el tiempo sale solo de la vertical",
  tuNProjectileHs: "← la misma idea del examen AP Physics 1",
  tuLeadRc: "Una constante de tiempo te lleva al 63 %. Con eso claro, los transitorios dejan de ser memoria.",
  tuQRc: "10 kΩ y 100 µF se cargan con 5 V. ¿Qué voltaje tiene el capacitor después de 1 s?",
  tuNRc: "← una constante de tiempo: siempre 63 %",
  tuRatesH: "Precios claros",
  tuRowSingle: "Uno a uno",
  tuRowSingleSub: "En línea o en persona",
  tuRowSemester: "Plan de semestre",
  tuRowSemesterSub: "sesiones, pago por adelantado",
  tuRowMonthly: "Plan mensual",
  tuRowMonthlySub: "sesiones, mismos días y horas cada semana",
  tuRowGroup: "Repaso de examen en grupo",
  tuRowGroupSub: "De 3 a 5 compañeros, 2 horas",
  tuRowGroupSubHs: "De 3 a 5 compañeros: EOC, AP, finales",
  tuGuar: "<mark>Si tu primera sesión no vale la pena, no la pagas.</mark><small>Estudiantes nuevos, uno por familia. Avísame en las 24 horas siguientes. La llamada inicial siempre es gratis.</small>",
  tuMeH: "Sobre mí",
  tuBio: "Soy Jose Diaz. Llevo más de 15 años trabajando como ingeniero en electrónica y firmware para equipos médicos y aeroespaciales. Estudié en la CUJAE, donde fui alumno ayudante de matemáticas y física, y doy tutorías en EE. UU. desde 2016.",
  tuM1: "Mi meta no es enseñarte.",
  tuM2: "Es que aprendas.",
  tuQ1: "¿Me haces la tarea o los quizzes en línea?",
  tuA1: "No. Te enseño a resolverlos por tu cuenta. Nunca hago trabajos que se califican.",
  tuQ2: "¿Y la inteligencia artificial?",
  tuA2: "La IA te explica cualquier tema a las 2 de la mañana. Pero no puede hacer el examen por ti. Te enseño a usarla para revisar tu trabajo.",
  tuQ3: "¿Qué pasa en la llamada?",
  tuA3: "Son 20 minutos, gratis. Vemos tu curso y dónde estás perdiendo puntos, y tú decides si soy el tutor adecuado.",
  tuQ1Hs: "¿Le haces la tarea?",
  tuA1Hs: "No. Le enseño a resolverla por su cuenta. Nunca hago trabajos que se califican.",
  tuA2Hs: "La IA le explica cualquier tema a las 2 de la mañana. Pero no puede hacer el examen por él. Le enseño a usarla para revisar su trabajo.",
  tuA3Hs: "Son 20 minutos, gratis, contigo y con tu hijo. Vemos la clase, las notas recientes y el próximo examen, y tú decides si soy el tutor adecuado.",
  tuBookH: "Agenda tu llamada gratis de 20 minutos",
  tuStep1: "Elige un horario",
  tuStep2: "Dime tu curso",
  tuStep2Hs: "Dime la clase",
  tuStep3: "Armamos un plan",
  tuFallback: '¿No cargó el calendario? <a href="https://cal.com/josediaztutoring/20min-es" target="_blank" rel="noopener">Ábrelo en Cal.com</a>.',
  tuAlt: "¿Prefieres escribir primero?",
  tuIndep: "Servicio independiente de tutorías. Sin afiliación con las instituciones mencionadas en este sitio.",
  tuPrivacy: "Privacidad",
  tuTerms: "Términos",
  tuBar: "Agenda tu llamada gratis",
  tuWaLabel: "Escribir por WhatsApp",
};
