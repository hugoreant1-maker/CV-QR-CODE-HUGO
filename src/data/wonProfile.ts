export interface ExperienceItem {
  company: string;
  role: string;
  period: string;
  highlights: string[];
}

export interface EducationItem {
  school: string;
  program: string;
  period: string;
  detail: string;
}

export const WON_PROFILE = {
  fullName: "Hugo Réant",
  nickname: "Won",
  title: "Business Manager · RH & Finance",
  location: "Paris, Île-de-France",
  summary:
    "Business Manager en cabinet de conseil, orienté développement commercial et performance des organisations. Parcours associant ingénierie d'affaires, gestion opérationnelle et relation client.",
  cvUrl: "/assets/aistudio/CV_Hugo_Reant_Photo_25748613.pdf",
  experiences: [
    {
      company: "Althéa",
      role: "Business Manager RH & Finance",
      period: "Sept. 2025 – aujourd'hui",
      highlights: [
        "Développement commercial auprès de grands groupes et d'acteurs du secteur public et privé.",
        "Offres de performance RH et Finance : optimisation des coûts, contributions sociales, patronales et fiscales, recouvrement IJSS/IJP et externalisation RH.",
        "Périmètres de conseil : stratégie amont, AMOA, transformation des organisations, conduite du changement, IA et automatisation.",
      ],
    },
    {
      company: "Expertimo",
      role: "Immobilier commercial (stage)",
      period: "Avr. – sept. 2025",
      highlights: [
        "Prospection commerciale et rédaction de baux de bureaux et de locaux commerciaux.",
      ],
    },
    {
      company: "Copains.Paris",
      role: "Commercial",
      period: "Juin 2024 – mars 2025",
      highlights: [
        "Participation à l'ouverture d'une boutique à Saint-Germain-des-Prés et suivi des KPI commerciaux (chiffre d'affaires, panier moyen, IDV, taux de transformation).",
        "Gestion de la relation client dans un environnement international et anglophone.",
      ],
    },
    {
      company: "Green River Cruises",
      role: "Responsable de base nautique & pilote",
      period: "Nov. 2023 – nov. 2024",
      highlights: [
        "Acquisition clients, croissance du chiffre d'affaires et gestion des coûts.",
        "Formation des saisonniers, communication digitale et locale, étude des prix concurrents et gestion opérationnelle des bateaux.",
      ],
    },
    {
      company: "Green River Cruises",
      role: "Pilote indépendant",
      period: "Juil. 2022 – aujourd'hui",
      highlights: [
        "Plus de 400 heures de navigation ; préparation, briefing et entretien des bateaux.",
      ],
    },
  ] as ExperienceItem[],
  education: [
    {
      school: "HEC Paris",
      program: "Formation en gestion d'investissement",
      period: "2026 – en cours",
      detail: "Gestion d'investissement dans un monde évolutif et volatile (avec AXA Investment Managers).",
    },
    {
      school: "ESCE International Business School",
      program: "Programme Grande École · Master Ingénierie d'affaires",
      period: "2025 – 2027",
      detail: "Spécialisation en développement commercial et ingénierie d'affaires.",
    },
    {
      school: "Université Sorbonne Nouvelle",
      program: "Licence Communication and Media Studies",
      period: "2022 – 2025",
      detail: "Fondamentaux de la communication stratégique et des médias.",
    },
  ] as EducationItem[],
  skills: [
    "Développement commercial",
    "Prospection",
    "CRM",
    "Analyse de KPI",
    "Gestion opérationnelle",
    "Marketing",
    "Excel",
    "Permis fluvial et mer",
    "ASP",
    "CRR fluvial et maritime",
  ],
};

export const SUGGESTED_PROMPTS = [
  "Présente-moi le parcours de Hugo",
  "Détaille les offres RH & Finance d'Althéa",
  "Prépare un pitch de 30 secondes pour un directeur financier",
  "Résume sa formation à HEC Paris et à l'ESCE",
];

export type VoiceOptionId = "Charon" | "Fenrir";

export interface VoiceOption {
  id: VoiceOptionId;
  label: string;
  descriptor: string;
}

export const VOICE_OPTIONS: VoiceOption[] = [
  {
    id: "Charon",
    label: "Charon · Posé",
    descriptor: "Voix masculine grave, posée et institutionnelle",
  },
  {
    id: "Fenrir",
    label: "Fenrir · Chaleureux",
    descriptor: "Voix masculine claire, engagée et dynamique",
  },
];
