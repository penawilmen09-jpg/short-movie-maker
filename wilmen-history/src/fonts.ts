import '@fontsource/cinzel/700.css'
import '@fontsource/montserrat/500.css'
import '@fontsource/montserrat/600.css'
import '@fontsource/montserrat/700.css'
import '@fontsource/montserrat/800.css'
import '@fontsource/montserrat/500-italic.css'

export async function loadFonts() {
  const specs = ['700 40px Cinzel', '500 30px Montserrat', '600 30px Montserrat', '700 30px Montserrat', '800 30px Montserrat', 'italic 500 30px Montserrat']
  await Promise.all(specs.map(s => document.fonts.load(s, 'AaÁáÑñ¿¡'))).catch(() => {})
  await document.fonts.ready
}
