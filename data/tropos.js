/* Plantillas de telenovela (español latino). Roles: A = protagonista, B = galán/aliado, C = villano.
   Cada escena: máx. 22 palabras de diálogo en total (cabe en un clip de 8 s). */
(function (g) {
  const FN = (g.FN = g.FN || {});

  FN.TROPOS = {
    traicion: {
      nombre: 'La traición',
      titulos: ['¡{A} descubre la traición de {B}!', 'El mensaje que destruyó a {A}', '{B} ocultaba algo… y {A} lo encontró'],
      escenas: [
        { beat: 'Gancho', lugar: 'la frutería al amanecer', plano: 'primer plano', camara: 'empuje lento hacia el rostro', pres: ['A', 'B'],
          accion: '{A} encuentra un mensaje misterioso en el teléfono de {B} y se le cae el jugo de las manos.',
          dialogo: [['A', '¿Quién es «mi dulce cereza», {B}?', 'shock'], ['B', 'Puedo explicarlo… no es lo que piensas.', 'miedo']] },
        { beat: 'Conflicto', lugar: 'la cocina de la frutería', plano: 'plano medio', camara: 'cámara en mano con ligero temblor', pres: ['A', 'B'],
          accion: '{B} intenta explicarse mientras {A} retrocede entre cajas de fruta, con lágrimas de jugo.',
          dialogo: [['A', 'Me juraste que éramos solo tú y yo.', 'tristeza'], ['B', 'Todo fue por protegerte, créeme.', 'desesperación']] },
        { beat: 'Complicación', lugar: 'la bodega oscura', plano: 'plano contrapicado', camara: 'paneo lento entre las sombras', pres: ['C'],
          accion: '{C} observa la discusión desde las sombras, sonríe y sostiene una carta sellada.',
          dialogo: [['C', 'Pobrecita… si supiera la verdad completa.', 'malicia']] },
        { beat: 'Giro', lugar: 'el patio trasero bajo la lluvia', plano: 'plano medio doble', camara: 'travelling lateral',  pres: ['A', 'C'],
          accion: '{C} entrega la carta a {A}: revela que {B} trabaja para {C} desde el principio.',
          dialogo: [['C', 'Léela. {B} siempre ha trabajado para mí.', 'triunfo'], ['A', 'No… no puede ser.', 'shock']] },
        { beat: 'Clímax', lugar: 'el techo de la frutería al atardecer', plano: 'plano y contraplano', camara: 'dolly circular alrededor de ambos', pres: ['A', 'B'],
          accion: '{A} confronta a {B} con la carta; ambos lloran frente al horizonte naranja.',
          dialogo: [['A', '¡Me traicionaste por dinero!', 'ira'], ['B', '¡No! ¡Lo hice para salvar a tu familia!', 'angustia']] },
        { beat: 'Cliffhanger', lugar: 'la calle vacía de noche', plano: 'plano general', camara: 'grúa ascendente', pres: ['A', 'B', 'C'],
          accion: '{A} se aleja sin mirar atrás, {B} cae de rodillas, y {C} le ofrece la mano a {A} desde la sombra.',
          dialogo: [['C', 'Ahora sí, {A}… ven conmigo.', 'malicia']] },
      ],
      cliffhanger: '{C} le ofrece la mano a {A}. ¿Aceptará {A}… o es una trampa?',
      eventos: [
        { tipo: 'hecho', texto: '{A} descubrió un mensaje secreto en el teléfono de {B}.' },
        { tipo: 'secreto', texto: '{B} trabaja para {C} (la carta lo prueba).', conocen: ['A', 'B', 'C'] },
        { tipo: 'hilo_abre', texto: '¿Aceptará {A} la mano de {C}?' },
      ],
    },

    secreto: {
      nombre: 'El secreto familiar',
      titulos: ['El baúl que nunca debió abrirse', '{A} y {B}: el secreto de veinte años', 'La foto que lo cambió todo'],
      escenas: [
        { beat: 'Gancho', lugar: 'el ático polvoriento', plano: 'primer plano', camara: 'empuje lento hacia la foto', pres: ['A', 'B'],
          accion: '{A} abre un baúl viejo y encuentra una foto de {B} de bebé; {B} aparece en la puerta.',
          dialogo: [['A', 'Esta foto… ¿por qué sales tú aquí?', 'confusión'], ['B', 'Nunca debiste abrir ese baúl.', 'miedo']] },
        { beat: 'Conflicto', lugar: 'la cocina de la finca', plano: 'plano medio', camara: 'cámara en mano', pres: ['A', 'B'],
          accion: '{B} se sienta con la foto en las manos y confiesa con voz quebrada.',
          dialogo: [['B', 'Soy tu hermano, {A}. Nos separaron al nacer.', 'tristeza'], ['A', 'Mentira. Mi familia me lo habría dicho.', 'negación']] },
        { beat: 'Complicación', lugar: 'el pasillo, tras la puerta', plano: 'plano detalle de la cerradura', camara: 'zoom lento', pres: ['C'],
          accion: '{C} escucha escondido tras la puerta y aprieta el puño con nerviosismo.',
          dialogo: [['C', 'Si se enteran de todo, perderé la herencia.', 'malicia']] },
        { beat: 'Giro', lugar: 'el despacho del abuelo', plano: 'plano medio doble', camara: 'travelling lateral', pres: ['B', 'C'],
          accion: '{C} deja caer sobre el escritorio un testamento sellado frente a {B}.',
          dialogo: [['C', 'El testamento dice que solo uno hereda la finca.', 'triunfo'], ['B', 'Entonces esto es una guerra.', 'ira']] },
        { beat: 'Clímax', lugar: 'el jardín bajo la luna', plano: 'plano y contraplano', camara: 'dolly circular', pres: ['A', 'B'],
          accion: '{A} y {B} se miran con lágrimas bajo la luna, sin saber si abrazarse.',
          dialogo: [['A', 'No quiero la finca. Te quiero a ti como hermano.', 'ternura'], ['B', 'No sé si puedo perdonar veinte años.', 'dolor']] },
        { beat: 'Cliffhanger', lugar: 'la finca en llamas de noche', plano: 'plano general', camara: 'grúa ascendente', pres: ['C'],
          accion: '{C} enciende una cerilla frente a la finca mientras se ve una silueta en la ventana.',
          dialogo: [['C', 'Si no hay finca… no hay herencia.', 'malicia']] },
      ],
      cliffhanger: 'La finca arde con {A} y {B} dentro. ¿Podrán escapar?',
      eventos: [
        { tipo: 'secreto', texto: '{A} y {B} son hermanos separados al nacer.', conocen: ['A', 'B', 'C'] },
        { tipo: 'hecho', texto: 'El testamento dice que solo uno hereda la finca.' },
        { tipo: 'hilo_abre', texto: '¿Sobrevivirán {A} y {B} al incendio de la finca?' },
      ],
    },

    triangulo: {
      nombre: 'El triángulo amoroso',
      titulos: ['{A}, {B} y {C}: un triángulo imposible', 'El anillo que lo cambió todo', '¿A quién ama {B} de verdad?'],
      escenas: [
        { beat: 'Gancho', lugar: 'el baile de la plaza', plano: 'plano medio', camara: 'travelling circular', pres: ['A', 'B'],
          accion: '{A} baila con {B} bajo luces de colores mientras {C} los observa con envidia al fondo.',
          dialogo: [['A', 'Contigo soy la fruta más dulce del mundo.', 'ternura'], ['B', 'Y tú eres mi razón de brillar.', 'amor']] },
        { beat: 'Conflicto', lugar: 'la pista de baile', plano: 'plano medio', camara: 'cámara en mano', pres: ['B', 'C'],
          accion: '{C} interrumpe el baile y extiende la mano hacia {B} con una sonrisa venenosa.',
          dialogo: [['C', 'Permiso… ¿me concedes esta pieza, {B}?', 'malicia'], ['B', '{C}, ahora no.', 'tensión']] },
        { beat: 'Complicación', lugar: 'el callejón detrás de la plaza', plano: 'plano contrapicado', camara: 'paneo lento', pres: ['A', 'C'],
          accion: '{C} arrincona a {A} contra la pared de ladrillo bajo un farol parpadeante.',
          dialogo: [['C', 'Aléjate de {B} o lo lamentarás.', 'amenaza'], ['A', 'No me das miedo.', 'valentía']] },
        { beat: 'Giro', lugar: 'la fuente de la plaza', plano: 'plano de reacción', camara: 'empuje rápido', pres: ['A', 'B', 'C'],
          accion: '{A} encuentra una foto antigua de {B} abrazando a {C} y se la muestra a ambos.',
          dialogo: [['A', '¿{B} fue tu prometido?', 'shock'], ['C', 'Y lo seguirá siendo.', 'triunfo']] },
        { beat: 'Clímax', lugar: 'el balcón iluminado por la luna', plano: 'plano y contraplano', camara: 'dolly in lento', pres: ['A', 'B'],
          accion: '{B} toma las manos de {A} en el balcón y la mira a los ojos.',
          dialogo: [['B', 'Te lo cuento todo. Jamás te mentiré otra vez.', 'sinceridad'], ['A', 'Una mentira más y me voy.', 'dolor']] },
        { beat: 'Cliffhanger', lugar: 'la puerta de la frutería de noche', plano: 'primer plano del anillo', camara: 'empuje lento', pres: ['C'],
          accion: '{C} sostiene a contraluz un anillo de compromiso con el nombre de {B} grabado.',
          dialogo: [['C', 'Mira lo que {B} me regaló ayer.', 'triunfo']] },
      ],
      cliffhanger: '{C} muestra un anillo con el nombre de {B}. ¿Mentía {B} otra vez?',
      eventos: [
        { tipo: 'hecho', texto: '{B} y {C} fueron pareja antes de conocer a {A}.' },
        { tipo: 'hecho', texto: '{C} asegura que {B} le regaló un anillo de compromiso.' },
        { tipo: 'hilo_abre', texto: '¿Dice la verdad {C} sobre el anillo?' },
      ],
    },

    boda: {
      nombre: 'La boda interrumpida',
      titulos: ['¡Esta boda no puede celebrarse!', 'El «sí, acepto» que nunca llegó', '{C} irrumpió en la boda de {A}'],
      escenas: [
        { beat: 'Gancho', lugar: 'el altar del jardín florido', plano: 'plano medio', camara: 'dolly in lento', pres: ['A', 'B', 'C'],
          accion: '{A} está frente al altar con {B} cuando las puertas del jardín se abren de golpe y entra {C}.',
          dialogo: [['A', 'Sí, acepto…', 'felicidad'], ['C', '¡Esta boda no puede celebrarse!', 'ira']] },
        { beat: 'Conflicto', lugar: 'el pasillo central del jardín', plano: 'plano general', camara: 'travelling hacia atrás', pres: ['B', 'C'],
          accion: 'Los invitados dan un grito ahogado; {B} baja del altar y enfrenta a {C}.',
          dialogo: [['B', '¿Qué haces aquí, {C}?', 'miedo'], ['C', 'Vengo a decir la verdad.', 'malicia']] },
        { beat: 'Complicación', lugar: 'frente al altar', plano: 'primer plano del documento', camara: 'empuje rápido', pres: ['A', 'C'],
          accion: '{C} muestra un documento viejo a {A}, que lo lee con los ojos muy abiertos.',
          dialogo: [['C', '{B} ya estuvo casado antes.', 'triunfo'], ['A', '¿Qué?', 'shock']] },
        { beat: 'Giro', lugar: 'detrás del altar', plano: 'plano medio doble', camara: 'cámara en mano', pres: ['A', 'B'],
          accion: '{B} toma de los hombros a {A} y confiesa con lágrimas.',
          dialogo: [['B', 'Era un matrimonio falso para salvar la finca.', 'angustia'], ['A', '¿Y por qué no me lo dijiste?', 'dolor']] },
        { beat: 'Clímax', lugar: 'el altar bajo los pétalos que caen', plano: 'plano y contraplano', camara: 'dolly circular', pres: ['A', 'B'],
          accion: '{A} se quita el anillo despacio y se lo pone en la mano a {B}.',
          dialogo: [['A', 'Necesito tiempo, {B}.', 'tristeza'], ['B', 'Te esperaré el tiempo que sea.', 'amor']] },
        { beat: 'Cliffhanger', lugar: 'la entrada del jardín', plano: 'primer plano', camara: 'empuje lento', pres: ['C'],
          accion: '{C} sonríe con calma y levanta el acta de matrimonio auténtica hacia la cámara.',
          dialogo: [['C', 'Y legalmente… sigo siendo su esposa.', 'triunfo']] },
      ],
      cliffhanger: '{C} afirma ser la esposa legal de {B}. ¿Qué dice el acta?',
      eventos: [
        { tipo: 'hecho', texto: 'La boda de {A} y {B} fue interrumpida por {C}.' },
        { tipo: 'secreto', texto: '{B} estuvo casado antes con {C} (supuestamente un matrimonio falso).', conocen: ['A', 'B', 'C'] },
        { tipo: 'hilo_abre', texto: '¿Es válida el acta de matrimonio de {C} y {B}?' },
      ],
    },
  };

  // Ganchos de texto en pantalla para los primeros 2 segundos (se añaden en edición).
  FN.GANCHOS = [
    '¡NO VAS A CREER LO QUE PASÓ!',
    'Esto cambia TODO…',
    'Ella no sabía lo que venía',
    '¡Mira hasta el final!',
    'El secreto salió a la luz',
    'Nadie lo vio venir…',
  ];

  FN.HASHTAGS_BASE = ['#frutinovela', '#telenovela', '#drama', '#animacion3d', '#fyp', '#reels', '#novelatiktok'];

  if (typeof module !== 'undefined') module.exports = FN;
})(typeof window !== 'undefined' ? window : globalThis);
