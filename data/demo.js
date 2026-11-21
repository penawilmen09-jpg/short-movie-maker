/* Serie de ejemplo: "Amor en la Frutería". Se crea con una semilla fija (resultado reproducible). */
(function (g) {
  const FN = (g.FN = g.FN || {});

  FN.crearDemo = () => {
    const p = FN.nuevoProyecto('Amor en la Frutería');
    p.serie.sinopsis = 'En el mercado más dulce del mundo, el amor, los secretos y las traiciones maduran juntos.';
    const mk = (o) => FN.bloquearPersonaje(FN.nuevoPersonaje(o));
    p.personajes = [
      mk({ id: 'fresia', nombre: 'Fresia', fruta: 'fresa', rol: 'protagonista',
        cuerpo: 'figura esbelta y baja, con hojas verdes como cabello recogido en moño', rostro: 'grandes ojos color miel con pestañas largas, boca pequeña y expresiva, mejillas sonrosadas',
        piel: 'piel roja brillante de fresa con pequeñas semillas doradas visibles y gotas de rocío',
        personalidad: 'dulce, valiente y terca; llora fácil pero nunca se rinde', muletillas: 'dice «ay, por favor» y «mi vida»',
        voz: 'voz femenina joven, cálida y clara, acento latino neutro, tono dulce que se quiebra con la emoción',
        vestuario: [{ id: 'base', nombre: 'Delantal del mercado', desc: 'un delantal blanco de mercado con bordes de encaje sobre un vestido amarillo pastel' }, { id: 'gala', nombre: 'Vestido de gala', desc: 'un vestido de gala rojo vino con escote corazón y guantes blancos' }] }),
      mk({ id: 'melon', nombre: 'Don Melón', fruta: 'melón', rol: 'galan',
        cuerpo: 'complexión robusta y alta, hombros anchos', rostro: 'ojos verdes de mirada profunda, ceja derecha arqueada, sonrisa segura, mandíbula marcada',
        piel: 'cáscara verde clara con textura de red fina y brillo húmedo',
        personalidad: 'galán noble, reservado, guarda un secreto por proteger a los suyos', muletillas: 'dice «créeme» y «mi cielo»',
        voz: 'voz masculina grave y aterciopelada, acento latino neutro, habla pausada con tono sincero',
        vestuario: [{ id: 'base', nombre: 'Traje azul', desc: 'un traje azul marino con camisa blanca y corbata de seda burdeos' }] }),
      mk({ id: 'limona', nombre: 'Limona Brava', fruta: 'limón', rol: 'villano',
        cuerpo: 'figura alta y angulosa, postura altiva', rostro: 'ojos amarillo intenso rasgados, ceja fina muy arqueada, sonrisa torcida',
        piel: 'cáscara amarilla brillante con poros finos y una pequeña punta en la cabeza',
        personalidad: 'manipuladora, elegante, jamás levanta la voz', muletillas: 'dice «querida» con ironía y «qué lástima»',
        voz: 'voz femenina madura, grave y sedosa, acento latino neutro, tono irónico y pausado',
        vestuario: [{ id: 'base', nombre: 'Abrigo negro', desc: 'un abrigo largo negro con cuello de piel y guantes de cuero violeta' }] }),
    ];
    const ep = FN.generarEpisodio(p, { tropo: 'traicion', semilla: 7, reparto: { A: 'fresia', B: 'melon', C: 'limona' } });
    FN.agregarEpisodio(p, ep);
    return p;
  };

  if (typeof module !== 'undefined') module.exports = FN;
})(typeof window !== 'undefined' ? window : globalThis);
