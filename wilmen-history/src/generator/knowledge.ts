// Base de conocimiento local (sin APIs ni créditos): guiones históricos revisados + composición visual de cada escena.
import type {
  Biome, CameraMove, LandscapeSpec, MapSpec, MusicMood, Particles, PersonKind, Prop, PropType, SfxTag
} from '../engine/types'

export interface SceneDef {
  title: string
  tag: string
  text: string
  desc: string
  map?: MapSpec
  land?: LandscapeSpec
  sfx?: SfxTag[]
  cam?: CameraMove
  part?: Particles
}
export interface TopicDef {
  id: string
  category: string
  title: string
  keywords: string[]
  mood: MusicMood
  scenes: SceneDef[]
}

export const CATEGORIES: { id: string; name: string; icon: string; keywords: string[]; example: string }[] = [
  { id: 'roma', name: 'Antigua Roma', icon: '🏛️', keywords: ['roma', 'romano', 'romanos', 'coliseo', 'gladiador', 'cesar', 'césar', 'legion', 'legión', 'emperador'], example: '¿Cómo era vivir en la antigua Roma?' },
  { id: 'egipto', name: 'Antiguo Egipto', icon: '🔺', keywords: ['egipto', 'egipcio', 'faraon', 'faraón', 'piramide', 'pirámide', 'nilo', 'momia', 'cleopatra'], example: 'Los secretos del antiguo Egipto' },
  { id: 'medieval', name: 'Edad Media', icon: '🏰', keywords: ['edad media', 'medieval', 'medioevo', 'castillo', 'caballero', 'feudal', 'vikingo', 'cruzada'], example: '¿Cómo era la vida en la Edad Media?' },
  { id: 'civilizaciones', name: 'Civilizaciones antiguas', icon: '🏺', keywords: ['mesopotamia', 'sumeria', 'sumerio', 'babilonia', 'civilizacion', 'civilización', 'fenicio', 'persa', 'indo', 'china antigua'], example: 'Mesopotamia: la cuna de la civilización' },
  { id: 'prehistoria', name: 'Prehistoria', icon: '🦣', keywords: ['prehistoria', 'prehistorico', 'prehistórico', 'neandertal', 'mamut', 'paleolitico', 'paleolítico', 'cavernicola', 'cavernícola', 'edad de hielo', 'glaciacion', 'glaciación', 'cromagnon'], example: 'Cómo vivían los humanos de la Edad de Hielo' },
  { id: 'imperios', name: 'Imperios desaparecidos', icon: '🗺️', keywords: ['cartago', 'anibal', 'aníbal', 'imperio', 'imperios', 'desaparecido', 'azteca', 'inca', 'bizantino', 'mongol'], example: 'Cartago, el imperio que Roma borró del mapa' },
  { id: 'vida-cotidiana', name: 'Vida cotidiana del pasado', icon: '🧺', keywords: ['grecia', 'griego', 'atenas', 'agora', 'ágora', 'dia en la vida', 'día en la vida', 'cotidiana', 'vida diaria', 'olimpico', 'olímpico'], example: 'Un día en la antigua Atenas' },
  { id: 'paises', name: 'Historia de los países', icon: '🌎', keywords: ['mexico', 'méxico', 'historia de', 'pais', 'país', 'nacion', 'nación', 'independencia'], example: 'Historia de México en 60 segundos' },
  { id: 'inventos', name: 'Inventos antiguos', icon: '⚙️', keywords: ['invento', 'inventos', 'rueda', 'imprenta', 'papel', 'brujula', 'brújula', 'escritura', 'invencion', 'invención'], example: 'Inventos antiguos que cambiaron el mundo' },
  { id: 'guerras', name: 'Guerras y acontecimientos', icon: '⚔️', keywords: ['guerra', 'batalla', 'termopilas', 'termópilas', 'esparta', 'espartano', 'leonidas', 'leónidas', 'conquista', 'revolucion', 'revolución'], example: 'La batalla de las Termópilas' }
]

// ---------- helpers de composición ----------
const P = (type: PropType, x: number, depth: number, o: Partial<Prop> = {}): Prop => ({ type, x, depth, ...o })
const who = (person: PersonKind, x: number, depth: number, o: Partial<Prop> = {}): Prop => P('person', x, depth, { person, ...o })
const land = (time: LandscapeSpec['time'], biome: Biome, props: Prop[], o: Partial<LandscapeSpec> = {}): LandscapeSpec =>
  ({ time, biome, mountains: true, props, ...o })
const map = (m: Partial<MapSpec> & Pick<MapSpec, 'land' | 'biome'>): MapSpec =>
  ({ regions: [], markers: [], routes: [], labels: [], ...m })

export const TOPICS: TopicDef[] = [
  // ======================= ROMA =======================
  {
    id: 'roma-vida', category: 'roma', mood: 'epic',
    title: '¿Cómo era vivir en la antigua Roma?',
    keywords: ['roma', 'romano', 'antigua roma', 'vivir en roma', 'gladiador', 'coliseo', 'imperio romano'],
    scenes: [
      { title: 'El Imperio', tag: 'Mediterráneo · siglo II', cam: 'zoom-in',
        text: 'Hace casi dos mil años, Roma dominaba el Mediterráneo. Su imperio se extendía desde Britania hasta Egipto.',
        desc: 'Mapa cenital del Mediterráneo; el territorio romano se expande en rojo con fronteras iluminadas.',
        map: map({ land: 'mediterranean', biome: 'mediterranean',
          regions: [{ name: 'Imperio Romano', cx: 0.5, cy: 0.5, r: 0.5, sx: 1.15, sy: 0.85, color: '#c0392b', start: 0.1, seed: 4 }],
          markers: [{ name: 'Roma', x: 0.5, y: 0.31, start: 0.2 }],
          routes: [{ points: [[0.5, 0.31], [0.35, 0.22], [0.12, 0.2]], start: 0.35, color: '#ffd479' }, { points: [[0.5, 0.31], [0.7, 0.45], [0.9, 0.55]], start: 0.45, color: '#ffd479' }],
          labels: [{ text: 'Mare Nostrum', x: 0.5, y: 0.6, kind: 'sea', size: 54 }, { text: 'Italia', x: 0.6, y: 0.22, kind: 'land', size: 40, start: 0.2 }] }) },
      { title: 'La gran ciudad', tag: 'Roma · apogeo', cam: 'pan-right', part: 'birds',
        text: 'En su apogeo, la ciudad de Roma pudo reunir cerca de un millón de habitantes, según los cálculos de los historiadores.',
        desc: 'Panorámica de la ciudad al atardecer: Coliseo, templos y acueductos.',
        land: land('sunset', 'mediterranean', [P('aqueduct', 0.2, 0.18), P('colosseum', 0.55, 0.38), P('temple', 0.9, 0.3), P('domus', 0.12, 0.55), P('tree', 0.85, 0.7), who('legionary', 0.4, 0.92, { walk: true })]), sfx: ['crowd', 'wind'] },
      { title: 'Las insulae', tag: 'Roma · vida urbana', cam: 'zoom-in', part: 'dust',
        text: 'La mayoría vivía en edificios de varios pisos llamados insulae: apretados, ruidosos y con riesgo de incendio.',
        desc: 'Calles con casas romanas de teja roja; gente caminando.',
        land: land('day', 'mediterranean', [P('domus', 0.2, 0.3), P('domus', 0.8, 0.3, { variant: 1 }), P('domus', 0.5, 0.45), P('market', 0.3, 0.72), who('woman', 0.62, 0.9, { walk: true }), who('merchant', 0.75, 0.86)]), sfx: ['crowd'] },
      { title: 'El pan y el vino', tag: 'Roma · alimentación', cam: 'pan-left',
        text: 'Se comía pan, aceitunas, queso y vino aguado, y el Estado repartía grano a los ciudadanos más pobres.',
        desc: 'Mercado con ánforas, puestos y comerciantes.',
        land: land('day', 'mediterranean', [P('market', 0.25, 0.5), P('market', 0.75, 0.55, { flip: true }), P('amphora', 0.1, 0.9), P('amphora', 0.9, 0.85), who('merchant', 0.45, 0.9), who('woman', 0.62, 0.86, { walk: true }), P('wheat', 0.5, 0.97)]), sfx: ['crowd'] },
      { title: 'Foro y termas', tag: 'Roma · el foro', cam: 'zoom-out',
        text: 'Las termas eran el centro de la vida social: allí la gente se bañaba, conversaba y cerraba negocios.',
        desc: 'El foro con columnas y senadores conversando.',
        land: land('day', 'mediterranean', [P('temple', 0.5, 0.25), P('columns', 0.2, 0.5), P('columns', 0.82, 0.55, { variant: 1 }), who('senator', 0.4, 0.9), who('senator', 0.58, 0.86, { flip: true })]), sfx: ['crowd', 'bell'] },
      { title: 'El Coliseo', tag: 'Roma · espectáculo', cam: 'zoom-in', part: 'dust',
        text: 'Y para entretener al pueblo, el Coliseo recibía a unos cincuenta mil espectadores en combates de gladiadores.',
        desc: 'El Coliseo al atardecer con gladiadores en primer plano.',
        land: land('sunset', 'mediterranean', [P('colosseum', 0.5, 0.4, { scale: 1.25 }), P('banner', 0.1, 0.8), P('banner', 0.9, 0.8, { variant: 0 }), who('gladiator', 0.35, 0.93), who('gladiator', 0.65, 0.9, { flip: true })]), sfx: ['crowd', 'drums'] },
      { title: 'El legado', tag: 'Roma · legado', cam: 'drift', part: 'birds',
        text: 'Roma construyó caminos, acueductos y leyes que aún nos influyen. Vivir allí era duro, pero inolvidable.',
        desc: 'Legionario ante un acueducto al amanecer.',
        land: land('dawn', 'mediterranean', [P('aqueduct', 0.5, 0.25, { scale: 1.2 }), P('temple', 0.12, 0.45), P('tree', 0.9, 0.6), who('legionary', 0.3, 0.92, { walk: true }), who('legionary', 0.5, 0.88, { walk: true })]), sfx: ['wind', 'birds'] }
    ]
  },
  // ======================= EGIPTO =======================
  {
    id: 'egipto-secretos', category: 'egipto', mood: 'ancient',
    title: 'Los secretos del antiguo Egipto',
    keywords: ['egipto', 'egipcio', 'faraon', 'piramide', 'nilo', 'momia', 'antiguo egipto'],
    scenes: [
      { title: 'El don del Nilo', tag: 'Egipto · 3100 a. C.', cam: 'zoom-in',
        text: 'Hace cinco mil años, a orillas del río Nilo, nació una de las civilizaciones más fascinantes de la historia.',
        desc: 'Mapa del Nilo atravesando el desierto; el valle se ilumina en verde.',
        map: map({ land: 'nile', biome: 'desert', rivers: true,
          regions: [{ name: 'Egipto', cx: 0.5, cy: 0.5, r: 0.22, sx: 0.75, sy: 2.1, color: '#e0b53d', start: 0.1, seed: 9 }],
          markers: [{ name: 'Menfis', x: 0.5, y: 0.3, start: 0.3 }, { name: 'Tebas', x: 0.52, y: 0.72, start: 0.45 }],
          labels: [{ text: 'Mar Mediterráneo', x: 0.45, y: 0.1, kind: 'sea', size: 40 }, { text: 'Nilo', x: 0.64, y: 0.5, kind: 'sea', size: 46 }, { text: 'Sahara', x: 0.18, y: 0.55, kind: 'land', size: 36, start: 0.4 }] }) },
      { title: 'Crecida y cosecha', tag: 'Egipto · el río', cam: 'pan-right', part: 'birds',
        text: 'Cada año el Nilo se desbordaba y dejaba un limo fértil que permitía cultivar trigo y cebada en pleno desierto.',
        desc: 'El Nilo con feluca, palmeras y campos de trigo.',
        land: land('day', 'desert', [P('felucca', 0.35, 0.18), P('palm', 0.1, 0.7), P('palm', 0.9, 0.65), P('wheat', 0.5, 0.9), P('wheat', 0.2, 0.96), P('obelisk', 0.8, 0.3)], { sea: true, dunes: true, mountains: false }), sfx: ['wind', 'birds'] },
      { title: 'El faraón', tag: 'Egipto · poder', cam: 'zoom-in',
        text: 'Gobernaba un faraón, considerado un dios viviente, rodeado de sacerdotes, escribas y funcionarios.',
        desc: 'Templo egipcio con el faraón y su corte.',
        land: land('sunset', 'desert', [P('egypt-temple', 0.5, 0.35), P('obelisk', 0.15, 0.45), P('obelisk', 0.88, 0.45), who('pharaoh', 0.5, 0.92), who('scribe', 0.28, 0.86), who('scribe', 0.72, 0.86, { flip: true })], { dunes: true, mountains: false }), sfx: ['wind', 'drums'] },
      { title: 'Las pirámides', tag: 'Guiza · 2560 a. C.', cam: 'pan-left',
        text: 'Las grandes pirámides de Guiza se levantaron hace unos cuatro mil quinientos años como tumbas para los reyes.',
        desc: 'Pirámides de Guiza y la Esfinge bajo un cielo despejado.',
        land: land('day', 'desert', [P('pyramid', 0.3, 0.14, { scale: 1.1 }), P('pyramid', 0.78, 0.1, { variant: 1 }), P('sphinx', 0.5, 0.55), P('palm', 0.9, 0.8), P('palm', 0.06, 0.88)], { dunes: true, mountains: false }), sfx: ['wind'] },
      { title: 'Jeroglíficos', tag: 'Egipto · escritura', cam: 'zoom-in', part: 'dust',
        text: 'Los escribas dominaban los jeroglíficos, una escritura de símbolos que solo pudo descifrarse gracias a la piedra de Rosetta.',
        desc: 'Escribas junto a un obelisco con un papiro flotando.',
        land: land('dawn', 'desert', [P('obelisk', 0.25, 0.4), P('egypt-temple', 0.78, 0.3), P('scroll', 0.5, 0.75, { scale: 1.2 }), who('scribe', 0.35, 0.92), who('scribe', 0.65, 0.9, { flip: true })], { dunes: true, mountains: false }), sfx: ['wind', 'bell'] },
      { title: 'La vida eterna', tag: 'Egipto · creencias', cam: 'pan-right', part: 'embers',
        text: 'Creían en la vida después de la muerte, por eso momificaban a los difuntos y los enterraban con tesoros.',
        desc: 'Noche en el templo, con antorchas encendidas.',
        land: land('night', 'desert', [P('egypt-temple', 0.5, 0.3, { scale: 1.1 }), P('torch', 0.22, 0.7), P('torch', 0.78, 0.7), P('torch', 0.38, 0.9), who('pharaoh', 0.62, 0.92)], { dunes: true, mountains: false }), sfx: ['wind', 'drums'] },
      { title: 'El legado', tag: 'Egipto · legado', cam: 'zoom-out', part: 'birds',
        text: 'Su cultura terminó hace más de dos mil años, pero su legado sigue asombrando al mundo.',
        desc: 'Atardecer sobre las pirámides.',
        land: land('sunset', 'desert', [P('pyramid', 0.5, 0.12, { scale: 1.3 }), P('sphinx', 0.3, 0.6), P('palm', 0.88, 0.75)], { dunes: true, mountains: false }), sfx: ['wind'] }
    ]
  },
  // ======================= EDAD MEDIA =======================
  {
    id: 'medieval-vida', category: 'medieval', mood: 'medieval',
    title: '¿Cómo era la vida en la Edad Media?',
    keywords: ['edad media', 'medieval', 'medioevo', 'castillo', 'caballero', 'feudal', 'vida medieval'],
    scenes: [
      { title: 'Mil años', tag: 'Europa · siglos V–XV', cam: 'zoom-in',
        text: 'La Edad Media duró cerca de mil años, desde la caída de Roma en el siglo cinco hasta el siglo quince.',
        desc: 'Mapa de Europa con reinos que se reparten el territorio.',
        map: map({ land: 'europe', biome: 'temperate',
          regions: [{ name: 'Francos', cx: 0.4, cy: 0.35, r: 0.2, color: '#2c6fbf', start: 0.1, seed: 2 }, { name: 'Sacro Imperio', cx: 0.62, cy: 0.3, r: 0.18, color: '#c9a227', start: 0.25, seed: 5 }, { name: 'Hispania', cx: 0.17, cy: 0.58, r: 0.14, color: '#a83a3a', start: 0.4, seed: 7 }],
          labels: [{ text: 'Europa', x: 0.5, y: 0.58, kind: 'land', size: 46 }, { text: 'Mar del Norte', x: 0.4, y: 0.08, kind: 'sea', size: 34 }] }) },
      { title: 'Reinos y feudos', tag: 'Europa · feudalismo', cam: 'pan-right', part: 'birds',
        text: 'Europa se dividía en reinos y feudos, y los señores levantaban castillos para protegerse.',
        desc: 'Castillo en la colina al amanecer.',
        land: land('dawn', 'temperate', [P('castle', 0.5, 0.35, { scale: 1.1 }), P('windmill', 0.12, 0.55), P('tree', 0.88, 0.6), P('house', 0.8, 0.7), who('knight', 0.35, 0.92, { walk: true })]), sfx: ['wind', 'birds'] },
      { title: 'Los campesinos', tag: 'Europa · el campo', cam: 'pan-left',
        text: 'La mayoría eran campesinos que trabajaban la tierra de un señor a cambio de protección.',
        desc: 'Campos de trigo, molino y campesinos trabajando.',
        land: land('day', 'temperate', [P('windmill', 0.78, 0.35), P('house', 0.2, 0.5), P('wheat', 0.5, 0.78), P('wheat', 0.2, 0.95), who('peasant', 0.4, 0.88, { walk: true }), who('peasant', 0.62, 0.92, { walk: true, flip: true })], { mountains: false }), sfx: ['wind', 'birds'], part: 'leaves' },
      { title: 'Los caballeros', tag: 'Europa · caballería', cam: 'zoom-in',
        text: 'Los caballeros, entrenados desde niños, juraban lealtad a su señor y combatían por él.',
        desc: 'Caballeros y estandartes ante un castillo.',
        land: land('sunset', 'temperate', [P('castle', 0.2, 0.3), P('banner', 0.08, 0.75, { variant: 1 }), P('banner', 0.92, 0.75, { variant: 2 }), who('knight', 0.4, 0.92), who('king', 0.62, 0.88), who('knight', 0.8, 0.94, { flip: true })]), sfx: ['horn', 'steps'] },
      { title: 'Monjes y libros', tag: 'Europa · la Iglesia', cam: 'pan-right',
        text: 'La Iglesia tenía enorme poder, y los monjes copiaban libros a mano en los monasterios.',
        desc: 'Iglesia con campanario y monjes.',
        land: land('dawn', 'temperate', [P('church', 0.5, 0.35), P('tree', 0.1, 0.7), P('tree', 0.9, 0.65), who('monk', 0.35, 0.9, { walk: true }), who('monk', 0.62, 0.86)]), sfx: ['bell', 'birds'] },
      { title: 'La peste negra', tag: 'Europa · 1347', cam: 'zoom-in', part: 'snow',
        text: 'En 1347 llegó la peste negra, que mató a millones de personas; se estima que a cerca de un tercio de Europa.',
        desc: 'Aldea bajo una tormenta.',
        land: land('storm', 'temperate', [P('house', 0.25, 0.4), P('house', 0.75, 0.45, { variant: 1 }), P('church', 0.5, 0.25), who('peasant', 0.5, 0.92)]), sfx: ['rain', 'wind', 'bell'] },
      { title: 'El renacer', tag: 'Europa · siglo XV', cam: 'zoom-out', part: 'birds',
        text: 'Aun así, de esa época nacieron universidades, catedrales góticas y ciudades que dieron paso al Renacimiento.',
        desc: 'Ciudad con catedral al amanecer.',
        land: land('dawn', 'temperate', [P('church', 0.3, 0.3, { scale: 1.3 }), P('castle', 0.85, 0.25), P('house', 0.55, 0.6), P('tree', 0.08, 0.8), who('scribe', 0.5, 0.92)]), sfx: ['bell', 'birds'] }
    ]
  },
  // ======================= CIVILIZACIONES =======================
  {
    id: 'mesopotamia', category: 'civilizaciones', mood: 'ancient',
    title: 'Mesopotamia: la cuna de la civilización',
    keywords: ['mesopotamia', 'sumeria', 'sumerio', 'babilonia', 'civilizaciones antiguas', 'tigris', 'eufrates', 'hammurabi'],
    scenes: [
      { title: 'Entre dos ríos', tag: 'Mesopotamia · 3500 a. C.', cam: 'zoom-in',
        text: 'Entre los ríos Tigris y Éufrates, hace más de cinco mil años, nacieron las primeras ciudades del mundo.',
        desc: 'Mapa de la Media Luna Fértil con las ciudades de Ur y Uruk iluminándose.',
        map: map({ land: 'fertile', biome: 'desert', rivers: true,
          regions: [{ name: 'Sumer', cx: 0.5, cy: 0.62, r: 0.2, color: '#2f9e6b', start: 0.1, seed: 3 }],
          markers: [{ name: 'Uruk', x: 0.45, y: 0.62, start: 0.3 }, { name: 'Ur', x: 0.52, y: 0.72, start: 0.45 }, { name: 'Babilonia', x: 0.5, y: 0.45, start: 0.6 }],
          labels: [{ text: 'Mesopotamia', x: 0.5, y: 0.3, kind: 'land', size: 44 }] }) },
      { title: 'Tierra entre ríos', tag: 'Mesopotamia · la región', cam: 'pan-right', part: 'birds',
        text: 'Esa región se llamó Mesopotamia, que en griego significa tierra entre ríos.',
        desc: 'Llanura fértil junto al río con palmeras.',
        land: land('day', 'desert', [P('palm', 0.15, 0.6), P('palm', 0.85, 0.55), P('hut', 0.3, 0.5), P('hut', 0.7, 0.42), P('felucca', 0.5, 0.2), who('peasant', 0.5, 0.92, { walk: true })], { sea: true, mountains: false, dunes: true }), sfx: ['wind', 'birds'] },
      { title: 'Riego y cosechas', tag: 'Sumer · agricultura', cam: 'pan-left',
        text: 'Los sumerios crearon canales de riego y cosechas abundantes que sostuvieron grandes ciudades como Ur y Uruk.',
        desc: 'Campos regados y campesinos.',
        land: land('day', 'steppe', [P('wheat', 0.3, 0.8), P('wheat', 0.75, 0.9), P('hut', 0.2, 0.4), P('hut', 0.82, 0.45), who('peasant', 0.5, 0.9, { walk: true }), who('woman', 0.64, 0.86)], { mountains: false }), sfx: ['wind', 'birds'] },
      { title: 'El zigurat', tag: 'Ur · templos', cam: 'zoom-in',
        text: 'En el centro de cada ciudad se alzaba un zigurat, un templo escalonado dedicado a sus dioses.',
        desc: 'Un zigurat dorado al atardecer.',
        land: land('sunset', 'desert', [P('ziggurat', 0.5, 0.3, { scale: 1.1 }), P('palm', 0.12, 0.7), P('palm', 0.9, 0.6), who('scribe', 0.35, 0.92), who('merchant', 0.65, 0.88)], { dunes: true, mountains: false }), sfx: ['wind', 'bell'] },
      { title: 'La escritura', tag: 'Sumer · 3200 a. C.', cam: 'zoom-in', part: 'dust',
        text: 'Allí se inventó la escritura cuneiforme: marcas sobre tablillas de arcilla para registrar cosechas y comercio.',
        desc: 'Un escriba y una tablilla flotante.',
        land: land('day', 'desert', [P('ziggurat', 0.82, 0.25), P('scroll', 0.5, 0.75, { scale: 1.3 }), who('scribe', 0.3, 0.92), who('merchant', 0.7, 0.9, { flip: true })], { dunes: true, mountains: false }), sfx: ['wind'] },
      { title: 'Hammurabi', tag: 'Babilonia · 1754 a. C.', cam: 'pan-right',
        text: 'Hacia 1754 antes de Cristo, el rey Hammurabi de Babilonia hizo grabar uno de los primeros códigos de leyes conocidos.',
        desc: 'El rey ante el palacio de Babilonia.',
        land: land('dawn', 'desert', [P('ziggurat', 0.25, 0.25), P('wall', 0.75, 0.3), who('king', 0.5, 0.92), who('scribe', 0.7, 0.88)], { dunes: true, mountains: false }), sfx: ['horn', 'wind'] },
      { title: 'El legado', tag: 'Mesopotamia · legado', cam: 'zoom-out', part: 'birds',
        text: 'De Mesopotamia heredamos la rueda, la escritura y la idea de vivir bajo leyes.',
        desc: 'La rueda y el zigurat al amanecer.',
        land: land('dawn', 'desert', [P('ziggurat', 0.6, 0.2), P('wheel', 0.25, 0.7, { scale: 1.1 }), P('palm', 0.9, 0.7)], { dunes: true, mountains: false }), sfx: ['wind', 'birds'] }
    ]
  },
  // ======================= PREHISTORIA =======================
  {
    id: 'edad-de-hielo', category: 'prehistoria', mood: 'primal',
    title: 'Cómo vivían los humanos de la Edad de Hielo',
    keywords: ['prehistoria', 'edad de hielo', 'mamut', 'neandertal', 'paleolitico', 'cavernicola', 'glaciacion', 'cromagnon', 'cazadores'],
    scenes: [
      { title: 'Un mundo helado', tag: 'Hace 20 000 años', cam: 'zoom-in', part: 'snow',
        text: 'Hace unos veinte mil años, enormes glaciares cubrían buena parte del norte de Europa, Asia y América.',
        desc: 'Mapa con casquete glaciar blanco y costas azules.',
        map: map({ land: 'ice-age', biome: 'tundra',
          regions: [{ name: 'Glaciar', cx: 0.5, cy: 0.12, r: 0.5, sx: 1.2, sy: 0.55, color: '#bfe6ff', start: 0.1, seed: 4 }],
          labels: [{ text: 'Glaciación', x: 0.5, y: 0.14, kind: 'land', size: 46 }] }) },
      { title: 'Mamuts y renos', tag: 'Edad de Hielo · fauna', cam: 'pan-right', part: 'snow',
        text: 'Entre mamuts, bisontes y renos vivían grupos nómadas de cazadores y recolectores.',
        desc: 'Un mamut cruza la estepa helada.',
        land: land('day', 'tundra', [P('mammoth', 0.35, 0.45, { scale: 1.1 }), P('pine', 0.9, 0.5), P('pine', 0.78, 0.45), P('rocks', 0.12, 0.7), who('hunter', 0.65, 0.92)], { snow: true }), sfx: ['wind'] },
      { title: 'La caza', tag: 'Edad de Hielo · supervivencia', cam: 'zoom-in', part: 'snow',
        text: 'Cazaban con lanzas de piedra y madera, y aprovechaban cada parte del animal: carne, pieles y huesos.',
        desc: 'Cazadores con lanzas frente a un mamut.',
        land: land('dawn', 'tundra', [P('mammoth', 0.7, 0.4), P('rocks', 0.15, 0.6), who('hunter', 0.25, 0.92), who('hunter', 0.42, 0.88, { walk: true })], { snow: true }), sfx: ['wind', 'steps'] },
      { title: 'El fuego', tag: 'Edad de Hielo · el fuego', cam: 'zoom-in', part: 'embers',
        text: 'El fuego los protegía del frío y de las fieras, y se convirtió en el centro de la vida del grupo.',
        desc: 'Hoguera de noche con cazadores alrededor.',
        land: land('night', 'tundra', [P('cave', 0.5, 0.35), P('campfire', 0.5, 0.85, { scale: 1.2 }), who('hunter', 0.28, 0.9), who('hunter', 0.72, 0.9, { flip: true }), P('pine', 0.92, 0.5)], { snow: true }), sfx: ['fire', 'wind'] },
      { title: 'Arte rupestre', tag: 'Altamira · España', cam: 'pan-left', part: 'dust',
        text: 'En las cuevas pintaron bisontes y caballos, como en Altamira, en España, con más de quince mil años de antigüedad.',
        desc: 'La entrada de una cueva iluminada por el fuego.',
        land: land('sunset', 'steppe', [P('cave', 0.5, 0.3, { scale: 1.2 }), P('torch', 0.25, 0.7), P('torch', 0.75, 0.7), who('hunter', 0.5, 0.92)], { mountains: true }), sfx: ['fire', 'wind'] },
      { title: 'Ropa y herramientas', tag: 'Edad de Hielo · vida diaria', cam: 'pan-right',
        text: 'Cosían abrigos con pieles y fabricaban herramientas de hueso, piedra y marfil.',
        desc: 'Campamento con cabañas.',
        land: land('day', 'tundra', [P('hut', 0.25, 0.4), P('hut', 0.75, 0.45), P('campfire', 0.5, 0.75), who('woman', 0.4, 0.92), who('hunter', 0.62, 0.88)], { snow: true }), sfx: ['wind', 'fire'] },
      { title: 'Una nueva era', tag: 'Hace 10 000 años', cam: 'zoom-out', part: 'birds',
        text: 'Hace unos diez mil años el clima cambió, nació la agricultura y comenzó una nueva era.',
        desc: 'El hielo se retira y aparecen campos verdes.',
        land: land('dawn', 'temperate', [P('hut', 0.3, 0.4), P('wheat', 0.65, 0.85), P('tree', 0.9, 0.6), who('peasant', 0.5, 0.92)], { mountains: true, snow: true }), sfx: ['birds', 'wind'] }
    ]
  },
  // ======================= IMPERIOS =======================
  {
    id: 'cartago', category: 'imperios', mood: 'war',
    title: 'Cartago, el imperio que Roma borró del mapa',
    keywords: ['cartago', 'anibal', 'guerras punicas', 'imperio desaparecido', 'fenicios', 'imperios desaparecidos'],
    scenes: [
      { title: 'Una colonia fenicia', tag: 'Cartago · 814 a. C.', cam: 'zoom-in',
        text: 'Cartago fue fundada por los fenicios, hacia el año 814 antes de Cristo, en la costa de lo que hoy es Túnez.',
        desc: 'Mapa del Mediterráneo; Cartago se ilumina en la costa africana.',
        map: map({ land: 'mediterranean', biome: 'mediterranean',
          regions: [{ name: 'Cartago', cx: 0.47, cy: 0.86, r: 0.2, color: '#8e44ad', start: 0.2, seed: 6 }],
          markers: [{ name: 'Cartago', x: 0.5, y: 0.83, start: 0.2 }],
          routes: [{ points: [[0.88, 0.45], [0.7, 0.62], [0.5, 0.83]], start: 0.3, color: '#ffd479' }],
          labels: [{ text: 'Mediterráneo', x: 0.5, y: 0.6, kind: 'sea', size: 52 }] }) },
      { title: 'Potencia marítima', tag: 'Cartago · comercio', cam: 'pan-right', part: 'birds',
        text: 'Su puerto y su poderosa flota la convirtieron en la gran potencia comercial del Mediterráneo occidental.',
        desc: 'Puerto con trirremes y barcos mercantes.',
        land: land('sunset', 'mediterranean', [P('trireme', 0.3, 0.3), P('ship', 0.72, 0.5), P('market', 0.25, 0.75), P('amphora', 0.85, 0.9), who('merchant', 0.5, 0.92)], { sea: true }), sfx: ['waves', 'crowd'] },
      { title: 'Rivales', tag: 'Mediterráneo · 264 a. C.', cam: 'zoom-in',
        text: 'Pero Roma crecía, y ambas potencias chocaron en tres guerras llamadas púnicas.',
        desc: 'Dos territorios en rojo y morado que se disputan el mar.',
        map: map({ land: 'mediterranean', biome: 'mediterranean',
          regions: [{ name: 'Roma', cx: 0.52, cy: 0.28, r: 0.24, color: '#c0392b', start: 0.1, seed: 4 }, { name: 'Cartago', cx: 0.47, cy: 0.88, r: 0.24, color: '#8e44ad', start: 0.1, seed: 6 }],
          markers: [{ name: 'Roma', x: 0.5, y: 0.31, start: 0.2 }, { name: 'Cartago', x: 0.5, y: 0.83, start: 0.2 }, { name: 'Sicilia', x: 0.57, y: 0.6, kind: 'battle', start: 0.5 }],
          routes: [{ points: [[0.5, 0.31], [0.55, 0.5], [0.57, 0.6]], start: 0.4, color: '#ff6a5c' }, { points: [[0.5, 0.83], [0.54, 0.7], [0.57, 0.6]], start: 0.45, color: '#c58bff' }] }) },
      { title: 'Aníbal', tag: 'Alpes · 218 a. C.', cam: 'pan-left', part: 'snow',
        text: 'En la segunda, el general Aníbal cruzó los Alpes con elefantes y puso en jaque a Roma durante años.',
        desc: 'Un ejército cruza las montañas nevadas.',
        land: land('dawn', 'tundra', [P('tent', 0.2, 0.4), P('pine', 0.85, 0.5), P('rocks', 0.5, 0.6), who('knight', 0.4, 0.92, { walk: true }), who('legionary', 0.62, 0.9, { walk: true })], { snow: true }), sfx: ['wind', 'horn'] },
      { title: 'Zama', tag: 'Zama · 202 a. C.', cam: 'zoom-in', part: 'dust',
        text: 'Sin embargo, en el año 202 antes de Cristo fue derrotado en Zama por Escipión el Africano.',
        desc: 'Campamento y estandartes antes de la batalla.',
        land: land('sunset', 'desert', [P('tent', 0.2, 0.35), P('tent', 0.8, 0.4, { variant: 1 }), P('banner', 0.08, 0.7), P('banner', 0.92, 0.7, { variant: 1 }), who('legionary', 0.4, 0.92), who('legionary', 0.62, 0.9, { flip: true })], { dunes: true, mountains: false }), sfx: ['drums', 'horn'] },
      { title: 'La destrucción', tag: 'Cartago · 146 a. C.', cam: 'zoom-in', part: 'embers',
        text: 'En 146 antes de Cristo, tras un largo asedio, Roma destruyó Cartago y la ciudad desapareció del mapa.',
        desc: 'Murallas y fuego al anochecer.',
        land: land('night', 'mediterranean', [P('wall', 0.5, 0.3, { scale: 1.1 }), P('tower', 0.15, 0.4), P('torch', 0.3, 0.8), P('torch', 0.75, 0.8), P('campfire', 0.5, 0.9)], { sea: true }), sfx: ['fire', 'drums', 'crowd'] },
      { title: 'Ruinas', tag: 'Túnez · hoy', cam: 'zoom-out', part: 'birds',
        text: 'Hoy sus ruinas, en el norte de Túnez, son Patrimonio de la Humanidad.',
        desc: 'Columnas rotas junto al mar al amanecer.',
        land: land('dawn', 'mediterranean', [P('columns', 0.35, 0.5, { variant: 1 }), P('columns', 0.78, 0.4, { variant: 1 }), P('palm', 0.1, 0.7), P('trireme', 0.6, 0.15)], { sea: true }), sfx: ['waves', 'birds'] }
    ]
  },
  // ======================= VIDA COTIDIANA =======================
  {
    id: 'atenas-dia', category: 'vida-cotidiana', mood: 'serene',
    title: 'Un día en la antigua Atenas',
    keywords: ['grecia', 'atenas', 'griego', 'agora', 'democracia', 'vida cotidiana', 'dia en la vida', 'antigua grecia'],
    scenes: [
      { title: 'La ciudad brillante', tag: 'Atenas · siglo V a. C.', cam: 'zoom-in',
        text: 'En el siglo quinto antes de Cristo, Atenas era la ciudad más brillante de Grecia.',
        desc: 'Mapa del Egeo con Atenas iluminada.',
        map: map({ land: 'aegean', biome: 'mediterranean',
          regions: [{ name: 'Ática', cx: 0.4, cy: 0.52, r: 0.13, color: '#2c6fbf', start: 0.15, seed: 2 }],
          markers: [{ name: 'Atenas', x: 0.4, y: 0.55, start: 0.2 }, { name: 'Esparta', x: 0.33, y: 0.68, start: 0.4 }],
          labels: [{ text: 'Mar Egeo', x: 0.58, y: 0.4, kind: 'sea', size: 46 }, { text: 'Grecia', x: 0.3, y: 0.3, kind: 'land', size: 42, start: 0.3 }] }) },
      { title: 'El amanecer', tag: 'Atenas · la mañana', cam: 'pan-right', part: 'birds',
        text: 'Los atenienses se levantaban al amanecer y comían pan con aceitunas, higos y un poco de vino.',
        desc: 'Casas y olivos al amanecer.',
        land: land('dawn', 'mediterranean', [P('domus', 0.2, 0.4), P('domus', 0.75, 0.35, { variant: 1 }), P('tree', 0.5, 0.55, { variant: 1 }), P('amphora', 0.9, 0.9), who('woman', 0.4, 0.92, { walk: true })]), sfx: ['birds', 'wind'] },
      { title: 'El ágora', tag: 'Atenas · el ágora', cam: 'zoom-out',
        text: 'Los hombres libres pasaban la mañana en el ágora, el mercado y centro de la vida pública.',
        desc: 'Mercado con puestos y columnas.',
        land: land('day', 'mediterranean', [P('temple', 0.5, 0.2), P('market', 0.2, 0.55), P('market', 0.8, 0.6, { flip: true }), P('columns', 0.5, 0.45, { variant: 1 }), who('merchant', 0.4, 0.92), who('senator', 0.6, 0.88)]), sfx: ['crowd'] },
      { title: 'La democracia', tag: 'Atenas · asamblea', cam: 'zoom-in',
        text: 'Allí nació la democracia: los ciudadanos varones votaban las leyes en la asamblea.',
        desc: 'Ciudadanos reunidos junto al templo.',
        land: land('day', 'mediterranean', [P('temple', 0.5, 0.28, { scale: 1.2 }), P('columns', 0.1, 0.6), who('senator', 0.3, 0.92), who('senator', 0.5, 0.9), who('senator', 0.7, 0.92, { flip: true })]), sfx: ['crowd', 'wind'] },
      { title: 'Quiénes quedaban fuera', tag: 'Atenas · sociedad', cam: 'pan-left',
        text: 'Mujeres y esclavos, en cambio, no tenían derechos políticos, y buena parte del trabajo recaía en ellos.',
        desc: 'Mujeres y trabajadores llevando ánforas.',
        land: land('sunset', 'mediterranean', [P('domus', 0.25, 0.35), P('amphora', 0.88, 0.9), who('woman', 0.4, 0.92, { walk: true }), who('peasant', 0.62, 0.88, { walk: true })]), sfx: ['crowd', 'wind'] },
      { title: 'Deporte y teatro', tag: 'Atenas · la tarde', cam: 'pan-right',
        text: 'Por las tardes se hacía deporte en el gimnasio o se asistía al teatro, donde se estrenaban tragedias y comedias.',
        desc: 'Teatro y templo al atardecer.',
        land: land('sunset', 'mediterranean', [P('temple', 0.2, 0.3), P('columns', 0.78, 0.45), P('banner', 0.9, 0.7, { variant: 1 }), who('gladiator', 0.4, 0.92), who('senator', 0.6, 0.88)]), sfx: ['crowd', 'bell'] },
      { title: 'El legado', tag: 'Grecia · legado', cam: 'zoom-out', part: 'birds',
        text: 'De Grecia heredamos la filosofía, el teatro y la idea misma de democracia.',
        desc: 'El templo sobre la colina bajo un cielo dorado.',
        land: land('sunset', 'mediterranean', [P('temple', 0.5, 0.25, { scale: 1.4 }), P('tree', 0.12, 0.7, { variant: 1 }), P('tree', 0.9, 0.6, { variant: 1 })], { sea: true }), sfx: ['waves', 'birds'] }
    ]
  },
  // ======================= PAÍSES =======================
  {
    id: 'mexico', category: 'paises', mood: 'epic',
    title: 'Historia de México en 60 segundos',
    keywords: ['mexico', 'mexicano', 'azteca', 'mexica', 'maya', 'tenochtitlan', 'independencia de mexico', 'historia de mexico'],
    scenes: [
      { title: 'Tres mil años', tag: 'México · 1200 a. C.', cam: 'zoom-in',
        text: 'México tiene una historia de más de tres mil años.',
        desc: 'Mapa de México con las culturas antiguas iluminándose.',
        map: map({ land: 'mexico', biome: 'tropical',
          regions: [{ name: 'Mesoamérica', cx: 0.52, cy: 0.6, r: 0.28, sx: 1.1, sy: 0.9, color: '#e0b53d', start: 0.1, seed: 4 }],
          markers: [{ name: 'Olmecas', x: 0.62, y: 0.62, start: 0.3 }, { name: 'Teotihuacán', x: 0.5, y: 0.5, start: 0.45 }, { name: 'Mayas', x: 0.82, y: 0.58, start: 0.6 }],
          labels: [{ text: 'México', x: 0.33, y: 0.3, kind: 'land', size: 52 }, { text: 'Golfo de México', x: 0.78, y: 0.3, kind: 'sea', size: 34 }] }) },
      { title: 'Grandes constructores', tag: 'Mesoamérica', cam: 'pan-right', part: 'birds',
        text: 'Primero florecieron los olmecas, luego Teotihuacán y los mayas, grandes constructores de pirámides y astrónomos.',
        desc: 'Pirámides entre la selva.',
        land: land('day', 'tropical', [P('pyramid', 0.5, 0.2, { scale: 1.1 }), P('pyramid', 0.15, 0.15, { variant: 1 }), P('palm', 0.85, 0.7), P('palm', 0.1, 0.85), who('scribe', 0.5, 0.92)], { mountains: true }), sfx: ['birds', 'wind'] },
      { title: 'Tenochtitlan', tag: 'Valle de México · 1325', cam: 'zoom-in',
        text: 'En 1325, los mexicas fundaron Tenochtitlan sobre un lago, y llegó a ser una de las mayores ciudades del mundo.',
        desc: 'Ciudad sobre el lago con templos.',
        land: land('sunset', 'tropical', [P('pyramid', 0.5, 0.25, { variant: 1, scale: 1.2 }), P('hut', 0.15, 0.4), P('hut', 0.85, 0.35), P('felucca', 0.3, 0.12), P('felucca', 0.72, 0.2)], { sea: true }), sfx: ['waves', 'drums'] },
      { title: 'La conquista', tag: 'Tenochtitlan · 1521', cam: 'zoom-in',
        text: 'En 1521, tras un largo asedio, Hernán Cortés y sus aliados indígenas tomaron Tenochtitlan.',
        desc: 'Barcos y ejércitos frente a la ciudad.',
        land: land('storm', 'tropical', [P('pyramid', 0.5, 0.2, { variant: 1 }), P('ship', 0.25, 0.3), P('ship', 0.78, 0.15), who('knight', 0.4, 0.92), who('hunter', 0.62, 0.9, { flip: true })], { sea: true }), sfx: ['drums', 'waves', 'horn'] },
      { title: 'La Nueva España', tag: 'Virreinato · 1521–1821', cam: 'pan-left',
        text: 'Durante tres siglos fue la Nueva España, parte del imperio español.',
        desc: 'Iglesia colonial y plaza.',
        land: land('day', 'mediterranean', [P('church', 0.5, 0.3, { scale: 1.2 }), P('house', 0.15, 0.5), P('house', 0.88, 0.5, { variant: 1 }), P('banner', 0.9, 0.8, { variant: 0 }), who('monk', 0.4, 0.92), who('peasant', 0.62, 0.9, { walk: true })]), sfx: ['bell', 'crowd'] },
      { title: 'La Independencia', tag: 'México · 1810–1821', cam: 'zoom-in', part: 'dust',
        text: 'El 16 de septiembre de 1810, el cura Miguel Hidalgo inició la lucha por la independencia, consumada en 1821.',
        desc: 'La iglesia y el repique de campanas al amanecer.',
        land: land('dawn', 'mediterranean', [P('church', 0.5, 0.3, { scale: 1.3 }), P('banner', 0.15, 0.75, { variant: 2 }), P('banner', 0.85, 0.75, { variant: 2 }), who('monk', 0.4, 0.92), who('peasant', 0.65, 0.9)]), sfx: ['bell', 'crowd', 'drums'] },
      { title: 'El México moderno', tag: 'México · 1910–1917', cam: 'zoom-out', part: 'birds',
        text: 'Después vinieron la República, la Revolución de 1910 y la Constitución de 1917, que moldearon el México moderno.',
        desc: 'Mapa final de México con su territorio actual.',
        map: map({ land: 'mexico', biome: 'tropical',
          regions: [{ name: 'México', cx: 0.5, cy: 0.5, r: 0.5, sx: 1.0, sy: 0.9, color: '#2a9d5a', start: 0.1, seed: 11 }],
          markers: [{ name: 'Ciudad de México', x: 0.55, y: 0.55, start: 0.4 }],
          labels: [{ text: 'México', x: 0.3, y: 0.3, kind: 'land', size: 56 }] }) }
    ]
  },
  // ======================= INVENTOS =======================
  {
    id: 'inventos', category: 'inventos', mood: 'mystery',
    title: 'Inventos antiguos que cambiaron el mundo',
    keywords: ['invento', 'inventos', 'rueda', 'imprenta', 'papel', 'brujula', 'escritura', 'inventos antiguos'],
    scenes: [
      { title: 'Ideas que cambiaron todo', tag: 'Antigüedad', cam: 'zoom-in',
        text: 'Algunos inventos de la antigüedad cambiaron a la humanidad para siempre.',
        desc: 'Mapa de Eurasia con focos de invención.',
        map: map({ land: 'eurasia', biome: 'steppe',
          regions: [{ name: 'Mesopotamia', cx: 0.4, cy: 0.5, r: 0.1, color: '#e0b53d', start: 0.1, seed: 2 }, { name: 'China', cx: 0.78, cy: 0.45, r: 0.16, color: '#c0392b', start: 0.3, seed: 8 }],
          markers: [{ name: 'Sumer', x: 0.4, y: 0.52, start: 0.2 }, { name: 'China', x: 0.78, y: 0.45, start: 0.4 }, { name: 'Maguncia', x: 0.2, y: 0.32, start: 0.6 }],
          routes: [{ points: [[0.4, 0.52], [0.6, 0.45], [0.78, 0.45]], start: 0.5, color: '#ffd479' }] }) },
      { title: 'La rueda', tag: 'Mesopotamia · 3500 a. C.', cam: 'zoom-in',
        text: 'La rueda aparece en Mesopotamia hacia el 3500 antes de Cristo, primero para la alfarería y luego para los carros.',
        desc: 'Una gran rueda de madera girando.',
        land: land('day', 'desert', [P('wheel', 0.5, 0.75, { scale: 1.7 }), P('hut', 0.2, 0.4), P('hut', 0.82, 0.35), P('amphora', 0.15, 0.92)], { dunes: true, mountains: false }), sfx: ['wind', 'steps'] },
      { title: 'La escritura', tag: 'Sumer · 3200 a. C.', cam: 'pan-right',
        text: 'Hacia el 3200 antes de Cristo, los sumerios inventaron la escritura cuneiforme sobre tablillas de arcilla.',
        desc: 'Un escriba con una tablilla.',
        land: land('sunset', 'desert', [P('ziggurat', 0.7, 0.25), P('scroll', 0.4, 0.75, { scale: 1.3 }), who('scribe', 0.6, 0.92)], { dunes: true, mountains: false }), sfx: ['wind'] },
      { title: 'El papel', tag: 'China · año 105', cam: 'zoom-in', part: 'leaves',
        text: 'En China, hacia el año 105, Cai Lun presentó un método para fabricar papel que se extendió por todo el mundo.',
        desc: 'Un pergamino flotando entre pinos.',
        land: land('dawn', 'temperate', [P('pine', 0.15, 0.5), P('pine', 0.85, 0.45), P('house', 0.25, 0.4, { variant: 1 }), P('scroll', 0.5, 0.75, { scale: 1.4 }), who('scribe', 0.7, 0.92)]), sfx: ['wind', 'birds'] },
      { title: 'La brújula', tag: 'China · Edad Media', cam: 'pan-left',
        text: 'También en China se desarrolló la brújula magnética, que durante la Edad Media ayudó a los navegantes.',
        desc: 'Barcos en el mar al atardecer.',
        land: land('sunset', 'temperate', [P('ship', 0.3, 0.3), P('ship', 0.75, 0.15, { scale: 0.9 }), P('rocks', 0.9, 0.8)], { sea: true }), sfx: ['waves', 'wind'] },
      { title: 'La imprenta', tag: 'Maguncia · 1450', cam: 'zoom-in',
        text: 'Hacia 1450, Johannes Gutenberg perfeccionó en Alemania la imprenta de tipos móviles, y los libros se multiplicaron.',
        desc: 'Un taller con libros y un monje.',
        land: land('day', 'temperate', [P('church', 0.25, 0.3), P('house', 0.8, 0.4), P('scroll', 0.5, 0.72, { scale: 1.3 }), who('monk', 0.4, 0.92), who('merchant', 0.65, 0.9)]), sfx: ['bell', 'crowd'] },
      { title: 'Curiosidad', tag: 'Hoy', cam: 'zoom-out', part: 'birds',
        text: 'Cada una de estas ideas nació de la curiosidad y sigue presente en nuestra vida diaria.',
        desc: 'Amanecer sobre un horizonte abierto.',
        land: land('dawn', 'temperate', [P('wheel', 0.25, 0.7), P('scroll', 0.62, 0.72, { scale: 1.1 }), P('tree', 0.9, 0.6)]), sfx: ['birds', 'wind'] }
    ]
  },
  // ======================= GUERRAS =======================
  {
    id: 'termopilas', category: 'guerras', mood: 'war',
    title: 'La batalla de las Termópilas',
    keywords: ['termopilas', 'esparta', 'espartano', 'leonidas', 'batalla', 'persas', 'jerjes', '300'],
    scenes: [
      { title: 'El ejército persa', tag: 'Grecia · 480 a. C.', cam: 'zoom-in',
        text: 'En el año 480 antes de Cristo, el enorme ejército del rey persa Jerjes avanzó hacia Grecia.',
        desc: 'Mapa: flecha persa desde el este hacia Grecia.',
        map: map({ land: 'aegean', biome: 'mediterranean',
          regions: [{ name: 'Persia', cx: 0.92, cy: 0.42, r: 0.3, color: '#8e44ad', start: 0.1, seed: 3 }, { name: 'Grecia', cx: 0.3, cy: 0.45, r: 0.2, color: '#2c6fbf', start: 0.3, seed: 6 }],
          routes: [{ points: [[0.95, 0.35], [0.7, 0.3], [0.45, 0.3], [0.33, 0.35]], start: 0.35, color: '#c58bff' }],
          markers: [{ name: 'Termópilas', x: 0.33, y: 0.37, kind: 'battle', start: 0.6 }],
          labels: [{ text: 'Mar Egeo', x: 0.58, y: 0.55, kind: 'sea', size: 42 }] }) },
      { title: 'El paso', tag: 'Termópilas', cam: 'pan-right',
        text: 'Para frenarlo, un pequeño ejército griego se plantó en el paso de las Termópilas, un estrecho desfiladero junto al mar.',
        desc: 'Un desfiladero entre montañas y el mar.',
        land: land('dawn', 'mediterranean', [P('rocks', 0.15, 0.5), P('rocks', 0.85, 0.45, { variant: 1 }), P('wall', 0.5, 0.3, { scale: 0.9 }), who('legionary', 0.4, 0.92), who('legionary', 0.6, 0.9, { flip: true })], { sea: true }), sfx: ['wind', 'waves'] },
      { title: 'Leónidas', tag: 'Esparta · 480 a. C.', cam: 'zoom-in',
        text: 'Lo lideraba Leónidas, rey de Esparta, con trescientos espartanos y miles de aliados de otras ciudades griegas.',
        desc: 'Guerreros con escudos y estandartes.',
        land: land('sunset', 'mediterranean', [P('banner', 0.1, 0.7, { variant: 0 }), P('banner', 0.9, 0.7, { variant: 0 }), P('tent', 0.2, 0.3), P('tent', 0.82, 0.35, { variant: 1 }), who('king', 0.5, 0.92), who('legionary', 0.3, 0.9), who('legionary', 0.7, 0.9, { flip: true })]), sfx: ['drums', 'horn'] },
      { title: 'Dos días de resistencia', tag: 'Termópilas · día 1–2', cam: 'pan-left', part: 'dust',
        text: 'Durante dos días resistieron los ataques persas, porque en el estrecho paso la superioridad numérica no servía.',
        desc: 'Choque de escudos en el desfiladero.',
        land: land('day', 'mediterranean', [P('rocks', 0.1, 0.45), P('rocks', 0.9, 0.5), who('legionary', 0.3, 0.9), who('legionary', 0.45, 0.94), who('hunter', 0.7, 0.9, { flip: true }), who('hunter', 0.85, 0.94, { flip: true })], { sea: true }), sfx: ['drums', 'steps', 'crowd'] },
      { title: 'La traición', tag: 'Termópilas · día 3', cam: 'zoom-in',
        text: 'Pero un traidor llamado Efialtes mostró a los persas un sendero para rodearlos.',
        desc: 'Un sendero oscuro entre rocas, de noche.',
        land: land('night', 'mediterranean', [P('rocks', 0.2, 0.5), P('rocks', 0.8, 0.4), P('torch', 0.5, 0.8), who('merchant', 0.6, 0.92)]), sfx: ['wind', 'steps'] },
      { title: 'El último combate', tag: 'Termópilas · día 3', cam: 'zoom-in', part: 'embers',
        text: 'Leónidas despidió a la mayoría de los aliados y se quedó con sus espartanos y unos pocos más, hasta el final.',
        desc: 'Los guerreros ante el fuego de los persas.',
        land: land('storm', 'mediterranean', [P('banner', 0.12, 0.7), P('torch', 0.88, 0.8), P('rocks', 0.5, 0.4), who('king', 0.4, 0.93), who('legionary', 0.6, 0.9, { flip: true })], { sea: true }), sfx: ['drums', 'rain'] },
      { title: 'Salamina', tag: 'Grecia · 480 a. C.', cam: 'zoom-out', part: 'birds',
        text: 'Su sacrificio dio tiempo a Grecia, que poco después venció a los persas en la batalla naval de Salamina.',
        desc: 'La flota griega en el mar al amanecer.',
        land: land('dawn', 'mediterranean', [P('trireme', 0.3, 0.3), P('trireme', 0.72, 0.5), P('rocks', 0.9, 0.85)], { sea: true }), sfx: ['waves', 'horn', 'wind'] }
    ]
  }
]

export function normalize(s: string): string {
  return s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9ñ ]+/g, ' ').replace(/\s+/g, ' ').trim()
}
