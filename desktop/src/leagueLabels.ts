import type { Lang } from "./i18n";

/** Simplified Chinese names for the PES 2019 Competition.bin codes. */
const ZH_COMPETITIONS: Record<string, string> = {
  FIFA_CLUB_WORLD_CUP: "世俱杯",
  UEFA_CHAMPIONS_LEAGU: "欧洲冠军联赛",
  UEFA_EUROPE_LEAGUE: "欧联杯",
  UEFA_SUPER_CUP: "欧洲超级杯",
  COPA_LIBERTADORES: "南美解放者杯",
  ENGLAND_D1_LEAGUE: "英超联赛",
  ITALY_D1_LEAGUE: "意甲联赛",
  SPAIN_D1_LEAGUE: "西甲联赛",
  FRANCE_D1_LEAGUE: "法甲联赛",
  NETHERLANDS_D1_LEAGU: "荷甲联赛",
  PORTUGAL_D1_LEAGUE: "葡超联赛",
  ENGLAND_D1_CUP: "英格兰足总杯",
  ITALY_D1_CUP: "意大利杯",
  SPAIN_D1_CUP: "西班牙国王杯",
  FRANCE_D1_CUP: "法国杯",
  NETHERLANDS_D1_CUP: "荷兰杯",
  PORTUGAL_D1_CUP: "葡萄牙杯",
  BRAZIL_D1_LEAGUE: "巴甲联赛",
  ARGENTINA_D1_LEAGUE: "阿甲联赛",
  CHILE_D1_LEAGUE: "智利甲级联赛",
  BRAZIL_D1_CUP: "巴西杯",
  FIFA_WORLD_CUP: "世界杯",
  FIFA_WORLD_CUP_EUROP: "世界杯欧洲区预选赛",
  FIFA_WORLD_CUP_NCAME: "世界杯中北美区预选赛",
  FIFA_WORLD_CUP_SAMER: "世界杯南美区预选赛",
  FIFA_WORLD_CUP_ASIA_: "世界杯亚洲区预选赛",
  FIFA_WORLD_CUP_AFRIC: "世界杯非洲区预选赛",
  EURO: "欧洲杯",
  COPA_AMERICA: "美洲杯",
  AFC_ASIA_CUP: "亚洲杯",
  AFRICA_NATIONS_CUP: "非洲国家杯",
  FAKE_KONAMI: "虚构球队（KONAMI）",
  FAKE_PES_LEAGUE_EURO: "PES 联赛（欧洲）",
  FAKE_PES_LEAGUE_SAME: "PES 联赛（南美）",
  FAKE_PES_LEAGUE_ASIA: "PES 联赛（亚洲）",
  FAKE_PES_CUP_EUROPE: "PES 杯赛（欧洲）",
  FAKE_PES_CUP_SAMERIC: "PES 杯赛（南美）",
  FAKE_PES_CUP_ASIA: "PES 杯赛（亚洲）",
  SPE_FRIENDLY_MATCH: "友谊赛",
  SPE_PRACTICE_MATCH: "训练赛",
  SPE_RETIREMENT_MATCH: "退役纪念赛",
  ARGENTINA_D1_CUP: "阿根廷杯",
  CHILE_D1_CUP: "智利杯",
  ENGLAND_D2_LEAGUE: "英冠联赛",
  FRANCE_D2_LEAGUE: "法乙联赛",
  ENGLAND_D2_PLAYOFF: "英冠升级附加赛",
  ENGLAND_SUPER_CUP: "英格兰社区盾",
  SPAIN_SUPER_CUP: "西班牙超级杯",
  FRANCE_SUPER_CUP: "法国超级杯",
  ITALY_SUPER_CUP: "意大利超级杯",
  NETHERLANDS_SUPER_CU: "荷兰超级杯",
  PORTUGAL_SUPER_CUP: "葡萄牙超级杯",
  ARGENTINA_SUPER_CUP: "阿根廷超级杯",
  FAKE_PES_SUPER_CUP_E: "PES 超级杯（欧洲）",
  FAKE_PES_SUPER_CUP_A: "PES 超级杯（亚洲）",
  KONAMI_LEAGUE: "科乐美联赛",
  SPE_ML_RETIREMENT_MA: "大师联赛退役纪念赛",
  CHAMPIONS_CUP_NA: "冠军杯（中北美）",
  CHAMPIONS_CUP_SA: "冠军杯（南美）",
  CHAMPIONS_CUP_ASIA: "冠军杯（亚洲）",
  WORLD_SELECTION: "世界全明星",
  BELGIUM_D1_LEAGUE: "比甲联赛",
  BELGIUM_CUP: "比利时杯",
  BELGIUM_SUPER_CUP: "比利时超级杯",
  RUSSIA_D1_LEAGUE: "俄超联赛",
  RUSSIA_CUP: "俄罗斯杯",
  RUSSIA_SUPER_CUP: "俄罗斯超级杯",
  SWITZERLAND_D1_LEAGU: "瑞士超级联赛",
  SWITZERLAND_CUP: "瑞士杯",
  TURKEY_D1_LEAGUE: "土超联赛",
  TURKEY_CUP: "土耳其杯",
  TURKEY_SUPER_CUP: "土耳其超级杯",
  COLOMBIA_D1_LEAGUE: "哥伦甲联赛",
  COLOMBIA_CUP: "哥伦比亚杯",
  COLOMBIA_SUPER_CUP: "哥伦比亚超级杯",
  CHINA_D1_LEAGUE: "中超联赛",
  CHINA_CUP: "中国足协杯",
  CHINA_SUPER_CUP: "中国超级杯",
  DENMARK_D1_LEAGUE: "丹超联赛",
  DENMARK_CUP: "丹麦杯",
  SCOTLAND_D1_LEAGUE: "苏超联赛",
  SCOTLAND_CUP: "苏格兰杯",
  THAILAND_D1_LEAGUE: "泰超联赛",
};

/** English overrides for codes that are truncated at the 20-character slot limit. */
const EN_COMPETITIONS: Record<string, string> = {
  UEFA_CHAMPIONS_LEAGU: "UEFA Champions League",
  NETHERLANDS_D1_LEAGU: "Netherlands D1 League",
  FIFA_WORLD_CUP_EUROP: "FIFA World Cup Europe Qualifiers",
  FIFA_WORLD_CUP_NCAME: "FIFA World Cup North America Qualifiers",
  FIFA_WORLD_CUP_SAMER: "FIFA World Cup South America Qualifiers",
  FIFA_WORLD_CUP_ASIA_: "FIFA World Cup Asia Qualifiers",
  FIFA_WORLD_CUP_AFRIC: "FIFA World Cup Africa Qualifiers",
  FAKE_PES_LEAGUE_EURO: "Fake PES League Europe",
  FAKE_PES_LEAGUE_SAME: "Fake PES League South America",
  FAKE_PES_CUP_SAMERIC: "Fake PES Cup South America",
  NETHERLANDS_SUPER_CU: "Netherlands Super Cup",
  FAKE_PES_SUPER_CUP_E: "Fake PES Super Cup Europe",
  FAKE_PES_SUPER_CUP_A: "Fake PES Super Cup Asia",
  SPE_ML_RETIREMENT_MA: "Master League Retirement Match",
  SWITZERLAND_D1_LEAGU: "Switzerland D1 League",
  CHILE_D1_LEAGUE: "Chile D1 League",
  FAKE_KONAMI: "Fake Konami",
  WORLD_SELECTION: "World Selection",
  EURO: "Euro",
};

const ACRONYMS = new Set(["UEFA", "FIFA", "AFC", "PES", "D1", "D2", "ML", "KONAMI", "SPE", "CPK"]);

function prettifyCode(code: string): string {
  return code
    .replace(/_+$/g, "")
    .split("_")
    .filter(Boolean)
    .map((part) =>
      ACRONYMS.has(part.toUpperCase())
        ? part.toUpperCase()
        : part.charAt(0).toUpperCase() + part.slice(1).toLowerCase()
    )
    .join(" ");
}

export function competitionName(code: string, lang: Lang): string {
  if (lang === "zh") return ZH_COMPETITIONS[code] ?? prettifyCode(code);
  return EN_COMPETITIONS[code] ?? prettifyCode(code);
}

export type LeagueKind = "league" | "cup" | "continental";

export function competitionKind(code: string): LeagueKind {
  const c = code.toUpperCase();
  if (c.startsWith("FAKE_PES_CUP") || c.includes("SUPER_CUP")) return "cup";
  if (c.startsWith("FAKE_PES_LEAGUE") || c === "KONAMI_LEAGUE" || /_D[12]_LEAGUE$/.test(c)) return "league";
  if (c.endsWith("_CUP") || c.includes("_CUP_") || c.endsWith("_PLAYOFF")) return "cup";
  return "continental";
}

export function groupLabel(stage: number, group: number, lang: Lang): string {
  if (stage === 0) return lang === "zh" ? "参赛名单" : "Roster";
  if (stage === 3) {
    const letter = String.fromCharCode(65 + Math.max(0, group - 1));
    return lang === "zh" ? `${letter} 组` : `Group ${letter}`;
  }
  if (lang === "zh") return group > 0 ? `阶段 ${stage} · 第 ${group} 组` : `阶段 ${stage}`;
  return group > 0 ? `Stage ${stage} · Group ${group}` : `Stage ${stage}`;
}

const CONFEDERATION_LABELS: Record<number, { zh: string; en: string }> = {
  1: { zh: "世界", en: "World" },
  2: { zh: "欧洲", en: "Europe" },
  3: { zh: "亚洲", en: "Asia" },
  4: { zh: "南美", en: "South America" },
  5: { zh: "非洲", en: "Africa" },
  6: { zh: "中北美", en: "North America" },
};

export function confederationLabel(value: number, lang: Lang): string {
  const item = CONFEDERATION_LABELS[value];
  if (!item) return lang === "zh" ? "其他" : "Other";
  return lang === "zh" ? item.zh : item.en;
}
