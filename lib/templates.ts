import type { Colors, FontId, LayoutId, Sample, Texts } from './canvas'
import type { VisualToolId } from './tools'

/** Forme attendue du sous-titre, pour que l'IA propose des textes adaptés au modèle. */
export type TextShape = 'plain' | 'list' | 'options' | 'versus' | 'table' | 'name'

export type Template = {
  id: string
  kinds: VisualToolId[]
  layout: LayoutId
  font: FontId
  colors: Colors
  sample?: Sample
  overlay?: number
  shape?: TextShape
  /** Utilisable aussi en bannière très large. */
  cover?: boolean
  /** Téléchargement réservé à l'offre Pro. */
  pro?: boolean
  fr: { name: string; texts: Texts }
  en: { name: string; texts: Texts }
}

export const templates: Template[] = [
  // Publications
  {
    id: 'annonce', kinds: ['post'], layout: 'statement', font: 'modern', colors: ['#001034', '#FF7300', '#FFFFFF'], cover: true,
    fr: { name: 'Annonce', texts: { badge: 'Annonce', headline: 'Une grande nouvelle arrive', subtitle: 'Rendez-vous lundi pour tout découvrir', footer: '@votrecompte' } },
    en: { name: 'Announcement', texts: { badge: 'News', headline: 'Something big is coming', subtitle: 'Join us on Monday to find out', footer: '@youraccount' } },
  },
  {
    id: 'promo', kinds: ['post', 'story'], layout: 'offer', font: 'impact', colors: ['#B3122B', '#FFD23F', '#FFFFFF'], cover: true,
    fr: { name: 'Promotion', texts: { badge: 'Offre limitée', highlight: '-30 %', headline: 'Sur toute la boutique', subtitle: 'Jusqu’à dimanche soir', footer: 'Commandez en message privé' } },
    en: { name: 'Sale', texts: { badge: 'Limited offer', highlight: '-30%', headline: 'On the whole store', subtitle: 'Until Sunday night', footer: 'Order by direct message' } },
  },
  {
    id: 'produit', pro: true, kinds: ['post', 'story'], layout: 'product', font: 'modern', colors: ['#F4EFE6', '#E4572E', '#1F2A24'], sample: 'product', cover: true,
    fr: { name: 'Produit', texts: { badge: 'Nouveauté', highlight: '25 000 F', headline: 'Le sac de tous les jours', subtitle: 'Cuir souple, trois couleurs au choix', footer: 'Je commande' } },
    en: { name: 'Product', texts: { badge: 'New in', highlight: '$49', headline: 'Your everyday bag', subtitle: 'Soft leather, three colors to choose from', footer: 'Order now' } },
  },
  {
    id: 'beaute', pro: true, kinds: ['post', 'story'], layout: 'arch', font: 'elegant', colors: ['#F6E7E1', '#A2453F', '#3B1F1F'], sample: 'person', cover: true,
    fr: { name: 'Beauté', texts: { badge: 'Salon et soins', headline: 'Prenez soin de vous', subtitle: 'Coiffure, soins et maquillage sur rendez-vous', footer: 'Réserver ma place' } },
    en: { name: 'Beauty', texts: { badge: 'Hair and care', headline: 'Take time for yourself', subtitle: 'Hair, skincare and makeup by appointment', footer: 'Book my slot' } },
  },
  {
    id: 'restaurant', pro: true, kinds: ['post'], layout: 'split', font: 'elegant', colors: ['#1E3A2F', '#F2B84B', '#FBF6EA'], sample: 'food', cover: true,
    fr: { name: 'Restaurant', texts: { badge: 'Plat du jour', headline: 'Le goût du fait maison', subtitle: 'Servi chaque midi, sur place ou à emporter', footer: 'Réserver une table' } },
    en: { name: 'Restaurant', texts: { badge: 'Dish of the day', headline: 'The taste of homemade', subtitle: 'Served every lunch, dine in or take away', footer: 'Book a table' } },
  },
  {
    id: 'evenement', pro: true, kinds: ['post', 'story'], layout: 'ticket', font: 'modern', colors: ['#24124D', '#FF5C8A', '#FFFFFF'],
    fr: { name: 'Événement', texts: { badge: 'Samedi', highlight: '12 déc.', headline: 'La soirée des créateurs', subtitle: '19 h · Entrée libre sur inscription', footer: 'Je m’inscris' } },
    en: { name: 'Event', texts: { badge: 'Saturday', highlight: 'Dec 12', headline: 'Creators’ night', subtitle: '7 pm · Free entry, sign-up required', footer: 'Sign me up' } },
  },
  {
    id: 'recrutement', kinds: ['post', 'story'], layout: 'poster', font: 'impact', colors: ['#FFFFFF', '#1746D1', '#0B1226'],
    fr: { name: 'Recrutement', texts: { badge: 'Offre d’emploi', headline: 'On recrute', subtitle: 'Vendeuse ou vendeur, temps plein', footer: 'Envoyez votre CV' } },
    en: { name: 'Hiring', texts: { badge: 'Job opening', headline: 'We are hiring', subtitle: 'Sales assistant, full time', footer: 'Send your resume' } },
  },
  {
    id: 'conseils', kinds: ['post', 'story'], layout: 'list', font: 'friendly', colors: ['#FFF6E5', '#0F7B6C', '#12312C'], shape: 'list',
    fr: { name: 'Conseils', texts: { badge: 'À enregistrer', headline: '3 réflexes avant de publier', subtitle: 'Relire le texte à voix haute\nVérifier le format de l’image\nPréparer la réponse aux questions', footer: 'Suivez-nous pour la suite' } },
    en: { name: 'Tips', texts: { badge: 'Save this', headline: '3 habits before you post', subtitle: 'Read the text out loud\nCheck the image format\nPrepare answers to questions', footer: 'Follow us for more' } },
  },
  {
    id: 'avis', pro: true, kinds: ['post', 'story'], layout: 'review', font: 'friendly', colors: ['#E9EEFF', '#3D5AF1', '#FFFFFF'], sample: 'person', shape: 'name',
    fr: { name: 'Avis client', texts: { highlight: '★★★★★', headline: 'Collez ici l’avis de votre client', subtitle: 'Prénom du client', footer: 'Produit ou service acheté' } },
    en: { name: 'Customer review', texts: { highlight: '★★★★★', headline: 'Paste your customer’s review here', subtitle: 'Customer’s first name', footer: 'Product or service purchased' } },
  },
  {
    id: 'citation', kinds: ['post', 'story'], layout: 'quote', font: 'elegant', colors: ['#111111', '#D9B26F', '#F7F2E8'], shape: 'name',
    fr: { name: 'Citation', texts: { headline: 'Commencer petit, mais commencer', subtitle: 'La pensée du lundi', footer: '@votrecompte' } },
    en: { name: 'Quote', texts: { headline: 'Start small, but start', subtitle: 'Monday thought', footer: '@youraccount' } },
  },
  {
    id: 'horaires', kinds: ['post', 'story'], layout: 'board', font: 'modern', colors: ['#0E2A47', '#4CC9B0', '#FFFFFF'], sample: 'scene', shape: 'table',
    fr: { name: 'Horaires et tarifs', texts: { badge: 'Infos pratiques', headline: 'Nos horaires', subtitle: 'Lundi au vendredi : 9 h à 18 h\nSamedi : 10 h à 16 h\nDimanche : fermé', footer: 'Écrivez-nous' } },
    en: { name: 'Hours and prices', texts: { badge: 'Good to know', headline: 'Opening hours', subtitle: 'Monday to Friday : 9 am to 6 pm\nSaturday : 10 am to 4 pm\nSunday : closed', footer: 'Message us' } },
  },
  {
    id: 'photo', kinds: ['post', 'story'], layout: 'editorial', font: 'modern', colors: ['#10231C', '#F6C445', '#FFFFFF'], sample: 'scene', cover: true,
    fr: { name: 'Photo pleine page', texts: { badge: 'À découvrir', headline: 'Votre photo raconte l’histoire', subtitle: 'Une phrase courte pour donner envie', footer: 'En savoir plus' } },
    en: { name: 'Full photo', texts: { badge: 'Discover', headline: 'Let your photo tell the story', subtitle: 'One short line to spark interest', footer: 'Learn more' } },
  },
  {
    id: 'invitation', pro: true, kinds: ['post', 'story'], layout: 'cinema', font: 'elegant', colors: ['#2B0F22', '#F0B7A4', '#FFF5F0'], sample: 'scene', overlay: 0.5, cover: true,
    fr: { name: 'Invitation', texts: { badge: 'Vous êtes invités', headline: 'Portes ouvertes', subtitle: 'Samedi 12 décembre, de 10 h à 17 h', footer: 'Votre adresse ici' } },
    en: { name: 'Invitation', texts: { badge: 'You are invited', headline: 'Open house', subtitle: 'Saturday, December 12, 10 am to 5 pm', footer: 'Your address here' } },
  },

  // Miniatures
  {
    id: 'mini-choc', kinds: ['thumbnail'], layout: 'marker', font: 'impact', colors: ['#0A0A0A', '#FFE600', '#FFFFFF'], sample: 'person', overlay: 0.35,
    fr: { name: 'Titre choc', texts: { headline: 'J’ai tout changé', subtitle: 'Et voici le résultat' } },
    en: { name: 'Bold title', texts: { headline: 'I changed everything', subtitle: 'Here is the result' } },
  },
  {
    id: 'mini-top', kinds: ['thumbnail'], layout: 'number', font: 'impact', colors: ['#14102B', '#FF4D2E', '#FFFFFF'], sample: 'person',
    fr: { name: 'Top et listes', texts: { highlight: '7', headline: 'erreurs à éviter', subtitle: 'La 4e est la pire' } },
    en: { name: 'Top lists', texts: { highlight: '7', headline: 'mistakes to avoid', subtitle: 'Number 4 is the worst' } },
  },
  {
    id: 'mini-versus', pro: true, kinds: ['thumbnail', 'story'], layout: 'versus', font: 'impact', colors: ['#0B2A6B', '#FF3B3B', '#FFFFFF'], shape: 'versus',
    fr: { name: 'Comparatif', texts: { badge: 'Le match', headline: 'Photo', highlight: 'VS', subtitle: 'Vidéo' } },
    en: { name: 'Comparison', texts: { badge: 'Face-off', headline: 'Photo', highlight: 'VS', subtitle: 'Video' } },
  },
  {
    id: 'mini-tuto', kinds: ['thumbnail'], layout: 'window', font: 'modern', colors: ['#103B36', '#7CF29C', '#FFFFFF'], sample: 'product',
    fr: { name: 'Tutoriel', texts: { badge: 'Tutoriel', headline: 'Le guide pour débuter', subtitle: 'Sans matériel particulier' } },
    en: { name: 'Tutorial', texts: { badge: 'Tutorial', headline: 'Step by step for beginners', subtitle: 'No special gear needed' } },
  },
  {
    id: 'mini-interview', pro: true, kinds: ['thumbnail'], layout: 'split', font: 'modern', colors: ['#FFFFFF', '#7A2BF5', '#17102B'], sample: 'person',
    fr: { name: 'Interview', texts: { badge: 'Interview', headline: 'Comment tout a commencé', subtitle: 'Prénom Nom, son métier' } },
    en: { name: 'Interview', texts: { badge: 'Interview', headline: 'How it all started', subtitle: 'First and last name, job title' } },
  },
  {
    id: 'mini-vlog', kinds: ['thumbnail'], layout: 'editorial', font: 'friendly', colors: ['#3A1407', '#FFB238', '#FFFFFF'], sample: 'scene',
    fr: { name: 'Vlog', texts: { badge: 'Vlog', headline: 'Une journée avec moi' } },
    en: { name: 'Vlog', texts: { badge: 'Vlog', headline: 'A day with me' } },
  },
  {
    id: 'mini-recette', pro: true, kinds: ['thumbnail'], layout: 'product', font: 'friendly', colors: ['#FFF3D6', '#D1401F', '#3A1B0E'], sample: 'food',
    fr: { name: 'Recette', texts: { badge: 'Recette', highlight: '20 min', headline: 'Le plat qui plaît à tous', subtitle: 'Avec 5 ingrédients' } },
    en: { name: 'Recipe', texts: { badge: 'Recipe', highlight: '20 min', headline: 'The dish everyone loves', subtitle: 'With 5 ingredients' } },
  },
  {
    id: 'mini-docu', pro: true, kinds: ['thumbnail'], layout: 'cinema', font: 'elegant', colors: ['#0D1B22', '#E0C08A', '#FFFFFF'], sample: 'scene', overlay: 0.35,
    fr: { name: 'Documentaire', texts: { badge: 'Le documentaire', headline: 'Au bout de la route', subtitle: 'Épisode 1' } },
    en: { name: 'Documentary', texts: { badge: 'The documentary', headline: 'The end of the road', subtitle: 'Episode 1' } },
  },
  {
    id: 'mini-annonce', kinds: ['thumbnail'], layout: 'statement', font: 'impact', colors: ['#FF7300', '#001034', '#001034'],
    fr: { name: 'Annonce', texts: { badge: 'Nouveau', headline: 'Il fallait que je vous le dise', subtitle: 'La chaîne évolue' } },
    en: { name: 'Announcement', texts: { badge: 'New', headline: 'I had to tell you this', subtitle: 'The channel is evolving' } },
  },

  // Stories
  {
    id: 'story-sondage', pro: true, kinds: ['story'], layout: 'poll', font: 'friendly', colors: ['#4B1FA8', '#FFC93C', '#FFFFFF'], sample: 'scene', overlay: 0.5, shape: 'options',
    fr: { name: 'Question', texts: { badge: 'À vous de choisir', headline: 'Plutôt matin ou soir ?', subtitle: 'Matin, sans hésiter\nSoir, toujours', footer: 'Répondez en message' } },
    en: { name: 'Question', texts: { badge: 'You choose', headline: 'Morning or evening person?', subtitle: 'Morning, always\nEvening, no doubt', footer: 'Reply by message' } },
  },
  {
    id: 'story-nouveau', kinds: ['story'], layout: 'split', font: 'modern', colors: ['#FFFFFF', '#FF7300', '#001034'], sample: 'product',
    fr: { name: 'Nouveau post', texts: { badge: 'Nouvelle publication', headline: 'À lire sur le profil', subtitle: 'Le sujet en une phrase', footer: 'Voir la publication' } },
    en: { name: 'New post', texts: { badge: 'New post', headline: 'Read it on the profile', subtitle: 'The topic in one line', footer: 'See the post' } },
  },
  {
    id: 'story-coulisses', pro: true, kinds: ['story'], layout: 'window', font: 'friendly', colors: ['#FCE4EC', '#D81B60', '#3A0A1E'], sample: 'person',
    fr: { name: 'Coulisses', texts: { badge: 'En coulisses', headline: 'Une journée à l’atelier', subtitle: 'Balayez pour voir la suite' } },
    en: { name: 'Behind the scenes', texts: { badge: 'Backstage', headline: 'A day in the workshop', subtitle: 'Swipe to see more' } },
  },
]

export const templatesFor = (kind: VisualToolId, cover = false) => templates.filter((item) => item.kinds.includes(kind) && (!cover || item.cover))
export const findTemplate = (id: string | null) => templates.find((item) => item.id === id)
