export const effectIds = ['hold', 'kenburns', 'kenburns-out', 'zoom-in', 'zoom-out', 'pan-left', 'pan-right', 'pulse', 'rise'] as const
export type EffectId = (typeof effectIds)[number]

export const transitionIds = ['cut', 'fade', 'dissolve', 'slide', 'slide-up', 'wipe', 'wipe-up', 'flash', 'zoom', 'black'] as const
export type TransitionId = (typeof transitionIds)[number]

export const overlayIds = ['gradient', 'bars', 'vignette', 'light', 'none'] as const
export type OverlayId = (typeof overlayIds)[number]

export const textPlaces = ['bottom', 'center', 'top'] as const
export type TextPlace = (typeof textPlaces)[number]

export type VideoFormat = {
  id: 'reel' | 'square' | 'wide'
  width: number
  height: number
  fr: string
  en: string
}

export type VideoTemplate = {
  id: string
  pro?: boolean
  beat: number
  transition: TransitionId
  effect: EffectId
  overlay: OverlayId
  textPlace: TextPlace
  transDuration: number
  colors: [string, string, string]
  fr: { name: string; badge: string; headline: string; subtitle: string }
  en: { name: string; badge: string; headline: string; subtitle: string }
}

export const videoFormats: VideoFormat[] = [
  { id: 'reel', width: 1080, height: 1920, fr: 'Reel / Short / TikTok', en: 'Reel / Short / TikTok' },
  { id: 'square', width: 1080, height: 1080, fr: 'Carré', en: 'Square' },
  { id: 'wide', width: 1920, height: 1080, fr: 'Paysage YouTube', en: 'YouTube landscape' },
]

export const videoTemplates: VideoTemplate[] = [
  {
    id: 'fondu',
    beat: 2.8,
    transition: 'fade',
    effect: 'kenburns',
    overlay: 'gradient',
    textPlace: 'bottom',
    transDuration: 0.55,
    colors: ['#001034', '#FF7300', '#FFFFFF'],
    fr: { name: 'Fondu doux', badge: 'Nouveau', headline: 'Votre titre ici', subtitle: 'Ajoutez vos photos ou vos clips' },
    en: { name: 'Soft fade', badge: 'New', headline: 'Your title here', subtitle: 'Add your photos or clips' },
  },
  {
    id: 'defile',
    beat: 2.3,
    transition: 'slide',
    effect: 'pan-left',
    overlay: 'light',
    textPlace: 'bottom',
    transDuration: 0.45,
    colors: ['#111111', '#FF7300', '#FFFFFF'],
    fr: { name: 'Défilé', badge: 'Reel', headline: 'Faites défiler vos images', subtitle: 'Glissement latéral, prêt à publier' },
    en: { name: 'Slide show', badge: 'Reel', headline: 'Let your images slide', subtitle: 'A lateral swipe, ready to post' },
  },
  {
    id: 'zoom',
    beat: 2.4,
    transition: 'zoom',
    effect: 'zoom-in',
    overlay: 'gradient',
    textPlace: 'bottom',
    transDuration: 0.5,
    colors: ['#24124D', '#FF5C8A', '#FFFFFF'],
    fr: { name: 'Zoom rythmé', badge: 'Clip', headline: 'Un rythme qui accroche', subtitle: 'Chaque plan avance vers vous' },
    en: { name: 'Pulse zoom', badge: 'Clip', headline: 'A rhythm that catches the eye', subtitle: 'Every shot moves toward you' },
  },
  {
    id: 'intro',
    beat: 3.1,
    transition: 'dissolve',
    effect: 'rise',
    overlay: 'gradient',
    textPlace: 'center',
    transDuration: 0.6,
    colors: ['#0F5C4D', '#FFD166', '#FFFFFF'],
    fr: { name: 'Intro story', badge: 'Boostopio', headline: 'Présentez votre offre', subtitle: 'Titre centré, plans qui se lèvent' },
    en: { name: 'Story intro', badge: 'Boostopio', headline: 'Introduce your offer', subtitle: 'Centered title, shots that rise' },
  },
  {
    id: 'coupe',
    beat: 1.8,
    transition: 'cut',
    effect: 'hold',
    overlay: 'none',
    textPlace: 'bottom',
    transDuration: 0,
    colors: ['#0B1226', '#FF7300', '#FFFFFF'],
    fr: { name: 'Coupe nette', badge: 'Cut', headline: 'Allez à l’essentiel', subtitle: 'Plans francs, sans transition' },
    en: { name: 'Hard cut', badge: 'Cut', headline: 'Keep it sharp', subtitle: 'Straight shots, no transition' },
  },
  {
    id: 'promo',
    pro: true,
    beat: 1.5,
    transition: 'flash',
    effect: 'pulse',
    overlay: 'light',
    textPlace: 'center',
    transDuration: 0.28,
    colors: ['#B3122B', '#FFD23F', '#FFFFFF'],
    fr: { name: 'Promo flash', badge: '-30 %', headline: 'Offre limitée', subtitle: 'Plans courts, flashs et urgence' },
    en: { name: 'Flash sale', badge: '-30%', headline: 'Limited offer', subtitle: 'Short cuts, flashes and urgency' },
  },
  {
    id: 'reveal',
    pro: true,
    beat: 2.6,
    transition: 'wipe',
    effect: 'kenburns-out',
    overlay: 'gradient',
    textPlace: 'bottom',
    transDuration: 0.7,
    colors: ['#F4EFE6', '#E4572E', '#1F2A24'],
    fr: { name: 'Révélation', badge: 'Avant / après', headline: 'Montrez la transformation', subtitle: 'Un rideau qui découvre le plan suivant' },
    en: { name: 'Reveal', badge: 'Before / after', headline: 'Show the change', subtitle: 'A wipe that uncovers the next shot' },
  },
  {
    id: 'cinema',
    pro: true,
    beat: 3.6,
    transition: 'black',
    effect: 'kenburns',
    overlay: 'bars',
    textPlace: 'bottom',
    transDuration: 0.8,
    colors: ['#0B1226', '#D9B26F', '#F7F2E8'],
    fr: { name: 'Cinématique', badge: 'Film', headline: 'Une ambiance soignée', subtitle: 'Barres cinéma, fondu au noir' },
    en: { name: 'Cinematic', badge: 'Film', headline: 'A polished mood', subtitle: 'Letterbox bars, fade to black' },
  },
  {
    id: 'cut',
    pro: true,
    beat: 1.35,
    transition: 'slide-up',
    effect: 'pulse',
    overlay: 'gradient',
    textPlace: 'bottom',
    transDuration: 0.22,
    colors: ['#001034', '#4CC9B0', '#FFFFFF'],
    fr: { name: 'Coupes vives', badge: 'TikTok', headline: 'Gardez l’attention', subtitle: 'Enchaînement rapide, glissement vertical' },
    en: { name: 'Hard cuts', badge: 'TikTok', headline: 'Hold attention', subtitle: 'A fast chain, vertical swipe' },
  },
  {
    id: 'quote',
    pro: true,
    beat: 4,
    transition: 'dissolve',
    effect: 'hold',
    overlay: 'vignette',
    textPlace: 'center',
    transDuration: 0.75,
    colors: ['#1A140C', '#E8C547', '#FFF8E7'],
    fr: { name: 'Citation', badge: 'Quote', headline: 'Une phrase forte', subtitle: 'Vignette sombre, texte au centre' },
    en: { name: 'Quote', badge: 'Quote', headline: 'A strong line', subtitle: 'Dark vignette, centered type' },
  },
]

export const findVideoTemplate = (id: string | null) => videoTemplates.find((item) => item.id === id) ?? videoTemplates[0]
