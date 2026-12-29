export interface KanjiPoemCouplet {
  /** Primary vertical poetic verse (right column, read top-to-bottom) */
  readonly line1: string
  /** Paired vertical poetic verse (staggered left column, read top-to-bottom) */
  readonly line2: string
  /** Short poetic English gloss for quiet metadata accents */
  readonly gloss: string
  /** Single-character micro-seal for compact square 24px badges */
  readonly seal: string
}

/**
 * Classical 5-character vertical Kanshi (漢詩) couplets for visual calligraphy motifs.
 * Intentionally literary rather than literal translations of English UI labels.
 */
export const KANJI_POEMS = {
  hero: {
    line1: '静中築万象',
    line2: '匠心貫歳月',
    gloss: 'In stillness, ten thousand forms endure',
    seal: '創',
  },
  workStructure: {
    line1: '精緻成骨格',
    line2: '方寸納乾坤',
    gloss: 'Precision forms the living frame',
    seal: '構',
  },
  workFlow: {
    line1: '流水通百脈',
    line2: '無声動万機',
    gloss: 'Currents unite a hundred channels',
    seal: '精',
  },
  workResilience: {
    line1: '堅牢守静寂',
    line2: '風雨不動揺',
    gloss: 'Steadfast walls guard quiet clarity',
    seal: '堅',
  },
  workHorizon: {
    line1: '微光映遠景',
    line2: '一線結虚実',
    gloss: 'Subtle light binds form and horizon',
    seal: '光',
  },
  benchmarks: {
    line1: '疾風瞬息間',
    line2: '毫厘定真偽',
    gloss: 'Swift wind within a single breath',
    seal: '証',
  },
  career: {
    line1: '一歩刻一石',
    line2: '千鍛出清響',
    gloss: 'A thousand forgings yield one clear ring',
    seal: '軌',
  },
  openSource: {
    line1: '衆流帰大海',
    line2: '共灯照夜道',
    gloss: 'Many streams return to one vast sea',
    seal: '共',
  },
  research: {
    line1: '微塵蔵宇宙',
    line2: '幽理探未踏',
    gloss: 'Within a quantum mote lies a universe',
    seal: '理',
  },
  education: {
    line1: '深根養高樹',
    line2: '学海無窮岸',
    gloss: 'Deep roots nourish the tall tree',
    seal: '学',
  },
  editorial: {
    line1: '墨痕留真意',
    line2: '静思照遠道',
    gloss: 'Traces of ink preserve true intent',
    seal: '墨',
  },
} as const satisfies Record<string, KanjiPoemCouplet>

export const WORK_POEM_STANZAS: readonly KanjiPoemCouplet[] = [
  KANJI_POEMS.workStructure,
  KANJI_POEMS.workFlow,
  KANJI_POEMS.workResilience,
  KANJI_POEMS.workHorizon,
] as const

export const YORU_PROJECT_POEMS: readonly KanjiPoemCouplet[] = [
  KANJI_POEMS.hero,
  KANJI_POEMS.workStructure,
  KANJI_POEMS.workFlow,
  KANJI_POEMS.workResilience,
  KANJI_POEMS.benchmarks,
  KANJI_POEMS.workHorizon,
  KANJI_POEMS.career,
  KANJI_POEMS.research,
] as const
