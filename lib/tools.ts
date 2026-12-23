export const families = ['posts', 'visuals', 'content', 'optimize'] as const
export type Family = (typeof families)[number]

export const textTools = ['caption', 'hashtags', 'ideas', 'planner', 'script', 'youtube', 'bio', 'rewrite'] as const
export const visualTools = ['post', 'thumbnail', 'story'] as const
export type TextToolId = (typeof textTools)[number]
export type VisualToolId = (typeof visualTools)[number]
export type ToolId = TextToolId | VisualToolId | 'resize' | 'compress' | 'video'

export type Tool = { id: ToolId; family: Family; fr: string; en: string; frText: string; enText: string; next: ToolId[] }

export const tools: Tool[] = [
  { id: 'caption', family: 'posts', fr: 'Générateur de légendes', en: 'Caption Generator', frText: 'Trois légendes à la bonne longueur pour votre réseau.', enText: 'Three captions at the right length for your network.', next: ['post', 'hashtags', 'rewrite'] },
  { id: 'hashtags', family: 'posts', fr: 'Générateur de hashtags', en: 'Hashtag Generator', frText: 'Une sélection prête à coller, des larges aux plus ciblés.', enText: 'A ready-to-paste mix, from broad to niche.', next: ['caption', 'ideas', 'planner'] },
  { id: 'ideas', family: 'posts', fr: 'Idées de publications', en: 'Post Ideas Generator', frText: 'Dix idées, dix accroches et trois séries sur votre sujet.', enText: 'Ten ideas, ten hooks and three series on your topic.', next: ['planner', 'caption', 'script'] },
  { id: 'planner', family: 'posts', fr: 'Calendrier éditorial', en: 'Content Planner', frText: 'Sept jours de contenu rédigé, à exporter dans un tableur.', enText: 'Seven days of written content, exportable to a spreadsheet.', next: ['post', 'story', 'caption'] },
  { id: 'post', family: 'visuals', fr: 'Créateur de publications', en: 'Social Media Post Maker', frText: 'Un visuel à vos couleurs pour Instagram, Facebook, LinkedIn ou X.', enText: 'A visual in your colors for Instagram, Facebook, LinkedIn or X.', next: ['caption', 'story', 'video'] },
  { id: 'thumbnail', family: 'visuals', fr: 'Créateur de miniatures YouTube', en: 'YouTube Thumbnail Maker', frText: 'Une miniature lisible en 1280 × 720.', enText: 'A readable 1280 × 720 thumbnail.', next: ['youtube', 'script', 'video'] },
  { id: 'story', family: 'visuals', fr: 'Créateur de stories', en: 'Story Maker', frText: 'Un visuel vertical qui respecte les zones masquées.', enText: 'A vertical visual that respects hidden areas.', next: ['post', 'video', 'caption'] },
  { id: 'video', family: 'visuals', fr: 'Créateur de vidéos', en: 'Video Maker', frText: 'Montage ou Direct : modèles, coupe, audio, ou caméra avec un visuel à l’écran.', enText: 'Edit or Live: templates, cuts, audio, or camera with an on-screen visual.', next: ['story', 'script', 'caption'] },
  { id: 'resize', family: 'visuals', fr: 'Redimensionneur d’images', en: 'Social Media Image Resizer', frText: 'La même image au format de chaque réseau.', enText: 'The same image in every network’s format.', next: ['compress', 'post', 'story'] },
  { id: 'script', family: 'content', fr: 'Scripts de vidéos courtes', en: 'Video Script Generator', frText: 'Texte à dire, plan de tournage et textes à l’écran.', enText: 'Spoken text, shot list and on-screen text.', next: ['video', 'story', 'caption'] },
  { id: 'youtube', family: 'content', fr: 'Titres et descriptions YouTube', en: 'YouTube Title Generator', frText: 'Dix titres, une description et trois idées de miniature.', enText: 'Ten titles, a description and three thumbnail ideas.', next: ['thumbnail', 'script', 'hashtags'] },
  { id: 'bio', family: 'optimize', fr: 'Générateur de bio', en: 'Bio Generator', frText: 'Une bio qui respecte la limite de votre réseau.', enText: 'A bio that fits your network’s limit.', next: ['ideas', 'caption', 'resize'] },
  { id: 'rewrite', family: 'optimize', fr: 'Reformulation de texte', en: 'Content Rewriter', frText: 'Votre texte, plus clair, plus court ou plus engageant.', enText: 'Your text, clearer, shorter or more engaging.', next: ['hashtags', 'post', 'planner'] },
  { id: 'compress', family: 'optimize', fr: 'Compresseur d’images', en: 'Image Compressor', frText: 'Une image plus légère, comparée avant et après.', enText: 'A lighter image, compared before and after.', next: ['resize', 'post', 'thumbnail'] },
]

export const findTool = (id: ToolId) => tools.find((tool) => tool.id === id)!
export const isText = (id: string): id is TextToolId => (textTools as readonly string[]).includes(id)
export const isVisual = (id: string): id is VisualToolId => (visualTools as readonly string[]).includes(id)
