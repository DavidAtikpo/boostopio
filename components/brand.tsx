import Link from 'next/link'

export default function Brand() {
  return (
    <Link className="brand" href="/" aria-label="Boostopio">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/logo.png" alt="" width={512} height={512} />
      <span>Boostopio</span>
    </Link>
  )
}
