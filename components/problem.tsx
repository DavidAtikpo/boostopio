import Link from 'next/link'
import { copy, type ErrorKey, type Lang } from '@/lib/i18n'

const upsell: ErrorKey[] = ['quota', 'pro', 'models']

/** Message d'erreur, avec un lien vers l'offre Pro quand elle lève la limite. */
export default function Problem({ lang, error }: { lang: Lang; error: ErrorKey | null }) {
  if (!error) return null
  const t = copy[lang]
  return (
    <p className="error">
      {t.errors[error]}
      {upsell.includes(error) && <> <Link className="text-link" href="/pro">{t.pro.see}</Link></>}
    </p>
  )
}
