export type LegalId = 'terms' | 'privacy' | 'gdpr'
type Block = { p: string } | { ul: string[] }
export type LegalDoc = { title: string; description: string; updated: string; intro: string; sections: { title: string; blocks: Block[] }[] }

const updatedFr = 'Dernière mise à jour : 23 décembre 2026.'
const updatedEn = 'Last updated: 23 December 2026.'

const fr: Record<LegalId, LegalDoc> = {
  terms: {
    title: 'Conditions d’utilisation',
    description: 'Règles d’accès et d’usage de Boostopio : outils, compte, offre Pro, contenus générés et responsabilités.',
    updated: updatedFr,
    intro: 'En utilisant Boostopio, vous acceptez les présentes conditions. Si vous n’êtes pas d’accord, n’utilisez pas le service. Ce document décrit le fonctionnement réel du site ; il ne remplace pas un conseil juridique.',
    sections: [
      {
        title: '1. L’éditeur et le service',
        blocks: [
          { p: 'Boostopio est un site web qui permet de rédiger des textes pour les réseaux sociaux, de créer des visuels et des vidéos, et de compresser ou redimensionner des images. L’éditeur est joignable via la page Contact.' },
          { p: 'Le service est proposé en français et en anglais. Il est utilisable sans compte pour la plupart des outils. Un compte est nécessaire pour retrouver l’historique sur tous vos appareils, et pour souscrire à l’offre Pro.' },
        ],
      },
      {
        title: '2. Accès et limites',
        blocks: [
          { p: 'L’accès au site est gratuit, sous réserve des quotas suivants, qui peuvent évoluer :' },
          { ul: [
            'Textes générés par IA : 5 par jour sans offre Pro, 100 par jour avec l’offre Pro.',
            'Modèles de visuels téléchargeables : une partie en gratuit, tous avec l’offre Pro.',
            'Modèles enregistrés dans le navigateur : 3 en gratuit, 20 avec l’offre Pro.',
            'Liens de partage d’un visuel : réservés à l’offre Pro.',
            'Des plafonds horaires existent aussi pour limiter les abus (génération, contact, codes de connexion, partage).',
          ] },
          { p: 'Le service est fourni « en l’état ». Une interruption, une erreur de génération ou une indisponibilité temporaire n’ouvrent pas droit à indemnité. Nous pouvons modifier, suspendre ou retirer un outil.' },
        ],
      },
      {
        title: '3. Compte',
        blocks: [
          { p: 'La connexion se fait par e-mail : un code à 6 chiffres, valable 10 minutes, est envoyé. Il n’y a pas de mot de passe. Le compte est créé à la première connexion réussie. Une session dure 60 jours.' },
          { p: 'Vous êtes responsable de l’adresse utilisée et des actions réalisées depuis votre session. Vous pouvez vous déconnecter ou supprimer le compte depuis la page Mon compte : l’adresse, les sessions et les textes enregistrés côté serveur sont alors effacés.' },
        ],
      },
      {
        title: '4. Offre Pro et paiement',
        blocks: [
          { p: 'L’offre Pro est un paiement unique pour 30 jours ou pour un an, sans renouvellement automatique. À la fin de la période, le compte repasse en offre gratuite ; vos textes restent enregistrés.' },
          { p: 'Le paiement est traité par FedaPay (Mobile Money) ou Stripe (carte). Nous ne stockons pas les numéros de carte. Un paiement ne prolonge l’offre qu’une fois ; une nouvelle période s’ajoute au temps restant.' },
          { p: 'Les prix sont indiqués en francs CFA sur la page Offre Pro. En cas d’échec de paiement, l’offre n’est pas activée.' },
        ],
      },
      {
        title: '5. Contenus, IA et propriété',
        blocks: [
          { p: 'Vous restez propriétaire des textes, photos, vidéos, fichiers audio et logos que vous fournissez. Vous garantissez disposer des droits nécessaires pour les utiliser.' },
          { p: 'Les textes générés le sont par un service d’intelligence artificielle (Anthropic), à partir de votre sujet et des options choisies. Ils peuvent contenir des approximations. Vous devez les relire avant toute publication. Vous êtes seul responsable de ce que vous publiez sur les réseaux sociaux.' },
          { p: 'Les modèles graphiques, mises en page, marques et le site lui-même restent la propriété de l’éditeur. Vous pouvez utiliser les visuels exportés pour votre communication, y compris professionnelle, tant que les photos et logos importés vous appartiennent.' },
          { p: 'Il est interdit d’utiliser le service pour produire un contenu illicite, diffamatoire, discriminatoire, trompeur, ou pour contourner les quotas, extraire le service de façon automatisée abusive, ou nuire à d’autres utilisateurs.' },
        ],
      },
      {
        title: '6. Images et vidéos',
        blocks: [
          { p: 'La compression, le redimensionnement et le montage vidéo (y compris l’audio et le Direct caméra) se font dans votre navigateur : le fichier ne quitte pas votre appareil. Le flux caméra et micro n’est pas envoyé sur nos serveurs.' },
          { p: 'Si vous demandez un lien de partage d’un visuel (offre Pro), l’image est envoyée à Cloudinary et devient accessible à toute personne disposant du lien.' },
        ],
      },
      {
        title: '7. Responsabilité',
        blocks: [
          { p: 'Boostopio n’est pas responsable des décisions de publication, des rejets par un réseau social, ni des dommages indirects (perte de chance, de chiffre d’affaires, d’image).' },
          { p: 'Dans la limite autorisée par la loi, la responsabilité de l’éditeur au titre du service est plafonnée au montant que vous avez payé pour l’offre Pro au cours des 12 derniers mois, ou à zéro si vous n’avez rien payé.' },
        ],
      },
      {
        title: '8. Modifications',
        blocks: [
          { p: 'Nous pouvons mettre à jour ces conditions. La date en tête de page fait foi. L’usage continu du site après une mise à jour vaut acceptation, sauf obligation légale contraire.' },
        ],
      },
      {
        title: '9. Contact',
        blocks: [
          { p: 'Pour toute question : page Contact. Les règles relatives aux données personnelles figurent dans la Politique de confidentialité et la page RGPD.' },
        ],
      },
    ],
  },
  privacy: {
    title: 'Politique de confidentialité',
    description: 'Quelles données Boostopio collecte, pourquoi, combien de temps, et avec quels prestataires — y compris l’IA, les paiements et le compte.',
    updated: updatedFr,
    intro: 'Cette politique explique le traitement des données personnelles sur Boostopio, conformément au RGPD lorsque celui-ci s’applique. Le responsable du traitement est l’éditeur du site, joignable via la page Contact.',
    sections: [
      {
        title: '1. Données collectées',
        blocks: [
          { p: 'Sans compte, vous pouvez utiliser les outils. Dans ce cas :' },
          { ul: [
            'Le sujet, le ton, l’objectif, le public et le texte source (reformulation) sont envoyés à Anthropic pour générer la réponse. Ils ne sont pas enregistrés dans notre base.',
            'L’historique récent et vos modèles de visuels restent dans votre navigateur (stockage local).',
            'La langue d’interface est mémorisée dans le navigateur.',
            'L’adresse IP peut servir, en mémoire et pour une durée courte, à limiter les abus (quotas).',
          ] },
          { p: 'Avec un compte :' },
          { ul: [
            'Adresse e-mail, code de connexion (empreinte, 10 minutes), session (cookie httpOnly, 60 jours).',
            'Jusqu’à 200 textes d’historique dans notre base (sujet, réseau, variantes).',
            'Date de fin de l’offre Pro, si vous avez payé.',
            'Référence de paiement auprès de FedaPay ou Stripe, sans numéro de carte.',
          ] },
          { p: 'Formulaire de contact : nom, e-mail, message, envoyés par e-mail à l’équipe.' },
          { p: 'Lien de partage Pro : le fichier visuel est hébergé chez Cloudinary.' },
          { p: 'Les photos, vidéos et fichiers audio importés dans les créateurs de visuels et de vidéos restent sur votre appareil, sauf si vous demandez un lien de partage.' },
          { p: 'Nous ne demandons pas de mot de passe. Nous ne vendons pas vos données. Nous n’utilisons pas de publicité ciblée ni de traceurs publicitaires.' },
        ],
      },
      {
        title: '2. Finalités et bases légales',
        blocks: [
          { ul: [
            'Fournir le service (génération, compte, historique, Pro) : exécution du contrat / mesures précontractuelles.',
            'Envoyer le code de connexion et répondre au contact : exécution du contrat ou intérêt légitime.',
            'Paiement Pro : exécution du contrat.',
            'Sécurité, quotas, lutte contre l’abus : intérêt légitime.',
            'Obligations comptables liées à un paiement : obligation légale.',
          ] },
        ],
      },
      {
        title: '3. Destinataires et sous-traitants',
        blocks: [
          { p: 'Selon l’usage, les données peuvent transiter par :' },
          { ul: [
            'Anthropic (génération des textes).',
            'L’hébergeur de la base PostgreSQL (comptes et historique).',
            'Le prestataire d’e-mail (codes et messages de contact).',
            'FedaPay ou Stripe (paiement).',
            'Cloudinary (image d’un lien de partage).',
          ] },
          { p: 'Certains prestataires sont situés hors de l’Espace économique européen. Le cas échéant, le transfert repose sur les mécanismes prévus par le RGPD (clauses types, décision d’adéquation ou mesures équivalentes du prestataire).' },
        ],
      },
      {
        title: '4. Durées de conservation',
        blocks: [
          { ul: [
            'Code de connexion : 10 minutes.',
            'Session : 60 jours, ou jusqu’à déconnexion.',
            'Historique serveur : tant que le compte existe, dans la limite de 200 textes.',
            'Historique et modèles dans le navigateur : jusqu’à ce que vous les effaciez ou vidiez les données du site.',
            'Messages de contact : le temps du traitement de la demande.',
            'Compteurs d’abus : en mémoire, réinitialisés au redémarrage du serveur.',
            'Données de paiement chez FedaPay / Stripe : selon leurs politiques.',
          ] },
        ],
      },
      {
        title: '5. Cookies et stockage local',
        blocks: [
          { p: 'Cookie strictement nécessaire : tcc_session, uniquement si vous êtes connecté, httpOnly, SameSite=Lax, durée 60 jours. Il authentifie la session. Sans lui, le compte ne fonctionne pas.' },
          { p: 'Stockage local (pas un cookie) : langue, historique hors compte, modèles de visuels. Vous pouvez le supprimer via les réglages du navigateur ou les boutons d’effacement du site.' },
          { p: 'Aucun cookie de mesure d’audience publicitaire n’est déposé. Le bandeau cookies n’est pas requis pour ce seul cookie de session essentiel, conformément aux lignes directrices habituelles ; cette analyse peut évoluer si nous ajoutons d’autres traceurs.' },
        ],
      },
      {
        title: '6. Sécurité',
        blocks: [
          { p: 'Les codes et jetons de session sont stockés sous forme d’empreinte, pas en clair. Les communications passent en HTTPS en production. Aucun dispositif n’est infaillible : signalez un incident via Contact.' },
        ],
      },
      {
        title: '7. Vos droits',
        blocks: [
          { p: 'Lorsque le RGPD s’applique, vous disposez des droits d’accès, de rectification, d’effacement, de limitation, d’opposition, de portabilité, et du droit d’introduire une réclamation auprès d’une autorité de contrôle. Le détail et la procédure sont sur la page RGPD.' },
          { p: 'Vous pouvez supprimer votre compte vous-même depuis Mon compte. Sans compte, effacez les données du site dans votre navigateur.' },
        ],
      },
      {
        title: '8. Mineurs',
        blocks: [
          { p: 'Le service n’est pas destiné aux enfants de moins de 16 ans. Si un compte a été créé par erreur, contactez-nous pour le supprimer.' },
        ],
      },
      {
        title: '9. Modifications',
        blocks: [
          { p: 'Cette politique peut être mise à jour. La date en tête de page prévaut.' },
        ],
      },
    ],
  },
  gdpr: {
    title: 'RGPD — vos droits',
    description: 'Comment exercer vos droits RGPD sur Boostopio : accès, rectification, effacement, portabilité, opposition, réclamation.',
    updated: updatedFr,
    intro: 'Le règlement général sur la protection des données (RGPD) s’applique lorsque nous traitons des données de personnes se trouvant dans l’Union européenne, ou lorsque le droit de l’Union l’exige. Cette page complète la Politique de confidentialité.',
    sections: [
      {
        title: '1. Responsable du traitement',
        blocks: [
          { p: 'L’éditeur de Boostopio, joignable par le formulaire Contact. Pour une demande RGPD, indiquez l’objet « RGPD » et l’adresse e-mail du compte concerné, le cas échéant.' },
        ],
      },
      {
        title: '2. Droits',
        blocks: [
          { ul: [
            'Accès : savoir si nous traitons des données vous concernant et en obtenir une copie.',
            'Rectification : corriger une adresse e-mail ou des textes inexacts (vous pouvez aussi éditer l’historique dans l’interface).',
            'Effacement : supprimer le compte (bouton dédié) ou demander l’effacement.',
            'Limitation : demander le gel d’un traitement dans les cas prévus par le règlement.',
            'Opposition : vous opposer à un traitement fondé sur l’intérêt légitime, pour des raisons tenant à votre situation.',
            'Portabilité : recevoir les textes de votre historique dans un format structuré (nous pouvons vous les transmettre, par exemple en JSON ou CSV).',
            'Retrait du consentement : la connexion n’utilise pas de consentement publicitaire ; supprimer le compte met fin au traitement lié au compte.',
          ] },
        ],
      },
      {
        title: '3. Comment les exercer',
        blocks: [
          { p: 'Écrivez-nous via la page Contact. Nous répondons dans un délai d’un mois, prolongeable de deux mois en cas de complexité, conformément à l’article 12 du RGPD. Nous pouvons demander une preuve d’identité raisonnable pour éviter de divulguer des données à un tiers.' },
          { p: 'Actions immédiates sans nous écrire :' },
          { ul: [
            'Déconnexion : met fin à la session en cours.',
            'Suppression du compte : efface e-mail, sessions et textes serveur.',
            'Effacer l’historique ou les modèles dans l’interface, ou vider les données du site dans le navigateur.',
          ] },
        ],
      },
      {
        title: '4. Réclamation',
        blocks: [
          { p: 'Vous pouvez saisir une autorité de contrôle, notamment la CNIL (France) si vous êtes concerné, ou l’autorité de votre pays de résidence dans l’UE. Cela n’empêche pas de nous écrire d’abord : nous traiterons la demande.' },
        ],
      },
      {
        title: '5. Données traitées (rappel)',
        blocks: [
          { p: 'E-mail et session si compte ; sujets et textes envoyés à l’IA au moment de la génération ; historique et modèles ; messages de contact ; références de paiement ; image d’un lien de partage. Détail des durées et prestataires : Politique de confidentialité.' },
        ],
      },
      {
        title: '6. Décisions automatisées',
        blocks: [
          { p: 'L’IA rédige des propositions de textes. Elle ne prend pas de décision produisant des effets juridiques vous concernant (pas de scoring de crédit, pas de profilage publicitaire). Vous restez libre d’utiliser, modifier ou jeter le résultat.' },
        ],
      },
    ],
  },
}

const en: Record<LegalId, LegalDoc> = {
  terms: {
    title: 'Terms of use',
    description: 'Rules for using Boostopio: tools, account, Pro plan, generated content and liability.',
    updated: updatedEn,
    intro: 'By using Boostopio you accept these terms. If you disagree, do not use the service. This document reflects how the site actually works; it is not legal advice.',
    sections: [
      {
        title: '1. Publisher and service',
        blocks: [
          { p: 'Boostopio is a website to write social-network copy, design visuals and videos, and compress or resize images. The publisher can be reached via the Contact page.' },
          { p: 'The service is offered in French and English. Most tools work without an account. An account is required to keep your history on every device, and to subscribe to Pro.' },
        ],
      },
      {
        title: '2. Access and limits',
        blocks: [
          { p: 'Access is free, subject to quotas that may change:' },
          { ul: [
            'AI-written texts: 5 per day without Pro, 100 per day with Pro.',
            'Downloadable visual templates: some are free, all with Pro.',
            'Saved templates in the browser: 3 free, 20 with Pro.',
            'Share links for a visual: Pro only.',
            'Hourly caps also limit abuse (generation, contact, sign-in codes, sharing).',
          ] },
          { p: 'The service is provided as is. Downtime, a failed generation or a temporary outage does not entitle you to compensation. We may change, suspend or remove a tool.' },
        ],
      },
      {
        title: '3. Account',
        blocks: [
          { p: 'You sign in by email: a 6-digit code, valid for 10 minutes, is sent. There is no password. The account is created on the first successful sign-in. A session lasts 60 days.' },
          { p: 'You are responsible for the address used and for actions from your session. You can sign out or delete the account from My account: the address, sessions and server-side texts are then erased.' },
        ],
      },
      {
        title: '4. Pro plan and payment',
        blocks: [
          { p: 'Pro is a one-time payment for 30 days or one year, with no automatic renewal. When the period ends, the account returns to the free plan; your texts stay saved.' },
          { p: 'Payment is handled by FedaPay (Mobile Money) or Stripe (card). We do not store card numbers. A payment can extend Pro only once; a new period is added to remaining time.' },
          { p: 'Prices are shown in CFA francs on the Pro page. If payment fails, Pro is not activated.' },
        ],
      },
      {
        title: '5. Content, AI and ownership',
        blocks: [
          { p: 'You keep ownership of the texts, photos, videos, audio files and logos you provide. You warrant that you have the rights to use them.' },
          { p: 'Generated texts come from an AI service (Anthropic), based on your topic and options. They may be imperfect. Proofread before posting. You alone are responsible for what you publish.' },
          { p: 'Graphic templates, layouts, trademarks and the site itself remain the publisher’s property. You may use exported visuals for your communication, including business use, provided imported photos and logos are yours.' },
          { p: 'You must not use the service for unlawful, defamatory, discriminatory or misleading content, to bypass quotas, to scrape the service abusively, or to harm other users.' },
        ],
      },
      {
        title: '6. Images and videos',
        blocks: [
          { p: 'Compression, resizing and video editing (including audio and live camera) run in your browser: the file does not leave your device. The camera and microphone stream is not sent to our servers.' },
          { p: 'If you request a share link (Pro), the visual is uploaded to Cloudinary and anyone with the link can open it.' },
        ],
      },
      {
        title: '7. Liability',
        blocks: [
          { p: 'Boostopio is not liable for publishing decisions, a network’s refusal to accept a post, or indirect loss (opportunity, revenue, reputation).' },
          { p: 'To the extent allowed by law, the publisher’s liability is capped at what you paid for Pro in the last 12 months, or zero if you paid nothing.' },
        ],
      },
      {
        title: '8. Changes',
        blocks: [
          { p: 'We may update these terms. The date at the top of the page prevails. Continued use after an update means acceptance, unless a legal rule says otherwise.' },
        ],
      },
      {
        title: '9. Contact',
        blocks: [
          { p: 'Questions: Contact page. Personal-data rules are in the Privacy policy and the GDPR page.' },
        ],
      },
    ],
  },
  privacy: {
    title: 'Privacy policy',
    description: 'What data Boostopio collects, why, for how long, and which processors are involved — including AI, payments and the account.',
    updated: updatedEn,
    intro: 'This policy explains how Boostopio processes personal data, in line with the GDPR where it applies. The controller is the site publisher, reachable via the Contact page.',
    sections: [
      {
        title: '1. Data we collect',
        blocks: [
          { p: 'Without an account you can still use the tools. In that case:' },
          { ul: [
            'Topic, tone, goal, audience and source text (rewriter) are sent to Anthropic to generate the answer. They are not stored in our database.',
            'Recent history and saved visual templates stay in your browser (local storage).',
            'Interface language is remembered in the browser.',
            'IP address may be used, in memory and for a short time, to enforce rate limits.',
          ] },
          { p: 'With an account:' },
          { ul: [
            'Email address, sign-in code (hashed, 10 minutes), session (httpOnly cookie, 60 days).',
            'Up to 200 history items in our database (topic, network, variants).',
            'Pro end date, if you paid.',
            'Payment reference with FedaPay or Stripe, no card number.',
          ] },
          { p: 'Contact form: name, email, message, sent by email to the team.' },
          { p: 'Pro share link: the visual file is hosted on Cloudinary.' },
          { p: 'Photos, videos and audio files imported into the visual and video makers stay on your device, unless you request a share link.' },
          { p: 'We do not ask for a password. We do not sell your data. We do not run targeted ads or advertising trackers.' },
        ],
      },
      {
        title: '2. Purposes and legal bases',
        blocks: [
          { ul: [
            'Providing the service (generation, account, history, Pro): contract / pre-contractual steps.',
            'Sending the sign-in code and answering contact messages: contract or legitimate interest.',
            'Pro payment: contract.',
            'Security, quotas, abuse prevention: legitimate interest.',
            'Accounting duties tied to a payment: legal obligation.',
          ] },
        ],
      },
      {
        title: '3. Recipients and processors',
        blocks: [
          { p: 'Depending on use, data may go through:' },
          { ul: [
            'Anthropic (text generation).',
            'The PostgreSQL host (accounts and history).',
            'The email provider (codes and contact messages).',
            'FedaPay or Stripe (payment).',
            'Cloudinary (share-link image).',
          ] },
          { p: 'Some processors are outside the EEA. Transfers then rely on GDPR mechanisms (standard contractual clauses, adequacy decision or equivalent safeguards).' },
        ],
      },
      {
        title: '4. Retention',
        blocks: [
          { ul: [
            'Sign-in code: 10 minutes.',
            'Session: 60 days, or until you sign out.',
            'Server history: while the account exists, capped at 200 items.',
            'Browser history and templates: until you clear them or the site’s stored data.',
            'Contact messages: for as long as needed to handle the request.',
            'Abuse counters: in memory, reset when the server restarts.',
            'Payment data at FedaPay / Stripe: according to their policies.',
          ] },
        ],
      },
      {
        title: '5. Cookies and local storage',
        blocks: [
          { p: 'Strictly necessary cookie: tcc_session, only if you are signed in, httpOnly, SameSite=Lax, 60 days. It authenticates the session. Without it the account cannot work.' },
          { p: 'Local storage (not a cookie): language, signed-out history, visual templates. You can delete it in the browser or with the site’s clear buttons.' },
          { p: 'No advertising analytics cookies are set. A cookie banner is not required for this essential session cookie alone under usual guidance; that may change if we add other trackers.' },
        ],
      },
      {
        title: '6. Security',
        blocks: [
          { p: 'Codes and session tokens are stored as hashes, not in plain text. Production traffic uses HTTPS. No setup is perfect: report an incident via Contact.' },
        ],
      },
      {
        title: '7. Your rights',
        blocks: [
          { p: 'Where the GDPR applies, you have rights of access, rectification, erasure, restriction, objection, portability, and the right to lodge a complaint with a supervisory authority. Details are on the GDPR page.' },
          { p: 'You can delete your account yourself from My account. Without an account, clear this site’s data in your browser.' },
        ],
      },
      {
        title: '8. Children',
        blocks: [
          { p: 'The service is not intended for children under 16. If an account was created by mistake, contact us to delete it.' },
        ],
      },
      {
        title: '9. Changes',
        blocks: [
          { p: 'This policy may be updated. The date at the top of the page prevails.' },
        ],
      },
    ],
  },
  gdpr: {
    title: 'GDPR — your rights',
    description: 'How to exercise GDPR rights on Boostopio: access, rectification, erasure, portability, objection, complaint.',
    updated: updatedEn,
    intro: 'The General Data Protection Regulation (GDPR) applies when we process data of people in the European Union, or when Union law requires it. This page complements the Privacy policy.',
    sections: [
      {
        title: '1. Controller',
        blocks: [
          { p: 'The publisher of Boostopio, via the Contact form. For a GDPR request, mention “GDPR” and the email of the account concerned, if any.' },
        ],
      },
      {
        title: '2. Rights',
        blocks: [
          { ul: [
            'Access: know whether we process data about you and obtain a copy.',
            'Rectification: correct an email or inaccurate texts (you can also edit history in the interface).',
            'Erasure: delete the account (dedicated button) or ask us to erase data.',
            'Restriction: freeze processing in the cases set out in the regulation.',
            'Objection: object to processing based on legitimate interest, for reasons relating to your particular situation.',
            'Portability: receive your history texts in a structured format (for example JSON or CSV).',
            'Withdrawing consent: sign-in does not rely on advertising consent; deleting the account ends account-related processing.',
          ] },
        ],
      },
      {
        title: '3. How to exercise them',
        blocks: [
          { p: 'Write via the Contact page. We reply within one month, extendable by two months if the request is complex, under Article 12 GDPR. We may ask for reasonable proof of identity so we do not disclose data to someone else.' },
          { p: 'Immediate actions without writing to us:' },
          { ul: [
            'Sign out: ends the current session.',
            'Delete account: erases email, sessions and server-side texts.',
            'Clear history or templates in the interface, or clear this site’s data in the browser.',
          ] },
        ],
      },
      {
        title: '4. Complaint',
        blocks: [
          { p: 'You may lodge a complaint with a supervisory authority, including CNIL (France) if relevant, or the authority of your EU country of residence. You can still write to us first: we will handle the request.' },
        ],
      },
      {
        title: '5. Data processed (summary)',
        blocks: [
          { p: 'Email and session if you have an account; topics and texts sent to the AI at generation time; history and templates; contact messages; payment references; an image for a share link. Retention and processors: Privacy policy.' },
        ],
      },
      {
        title: '6. Automated decisions',
        blocks: [
          { p: 'The AI drafts text suggestions. It does not take a decision with legal effects about you (no credit scoring, no ad profiling). You remain free to use, edit or discard the result.' },
        ],
      },
    ],
  },
}

export const legal = { fr, en } as const

export const legalMeta: Record<LegalId, { path: string; title: string; description: string }> = {
  terms: { path: '/conditions', title: fr.terms.title, description: fr.terms.description },
  privacy: { path: '/confidentialite', title: fr.privacy.title, description: fr.privacy.description },
  gdpr: { path: '/rgpd', title: fr.gdpr.title, description: fr.gdpr.description },
}
