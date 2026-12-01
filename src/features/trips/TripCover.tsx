// Обложка поездки: фото (signed URL) или плейсхолдер-градиент. Градиент выбирается по id —
// у каждой поездки свой и не меняется между экранами.

const GRADIENTS = [
  'linear-gradient(160deg,#F6B48C 0%,#F08A6E 55%,#C9566A 100%)',
  'linear-gradient(160deg,#E9DDF6 0%,#C9B6E8 50%,#8F7FC0 100%)',
  'linear-gradient(160deg,#BFDDF2 0%,#8DB6D6 55%,#5E8A74 100%)',
  'linear-gradient(160deg,#FCE6B4 0%,#F5C98A 55%,#D9A26A 100%)',
  'linear-gradient(160deg,#9FB6D9 0%,#C3B4CF 55%,#E9C2B5 100%)',
  'linear-gradient(160deg,#CFE2D6 0%,#9DC1AB 55%,#5E8A74 100%)',
  'linear-gradient(160deg,#F6D3D6 0%,#E4A5AE 55%,#B9707D 100%)',
  'linear-gradient(160deg,#BFE3DE 0%,#82BDB5 55%,#4E9A92 100%)',
]

function coverGradient(id: string): string {
  let h = 0
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0
  return GRADIENTS[h % GRADIENTS.length]
}

/** Картинка обложки внутри .trip__cover / .hero (позиционирование — в CSS). */
export function CoverArt({ id, url }: { id: string; url: string | null | undefined }) {
  return url ? (
    <img className="cover-img" src={url} alt="" decoding="async" />
  ) : (
    <div className="cover-img cover-img--placeholder" style={{ background: coverGradient(id) }} aria-hidden="true" />
  )
}
