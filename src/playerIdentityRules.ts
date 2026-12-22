export const playerAvatars = ["king", "queen", "rook", "bishop", "knight", "pawn"] as const;
export type PlayerAvatarId = (typeof playerAvatars)[number];
export type PlayerIdentity = { alias: string; nationality: string; avatar?: PlayerAvatarId | null };

const countryCodes = "AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW".split(" ");
const countryNames = new Intl.DisplayNames(["en"], { type: "region", fallback: "none" });
export const nationalities = countryCodes
  .map(code => ({ code, name: countryNames.of(code) ?? code }))
  .sort((a, b) => a.name.localeCompare(b.name));

export function nationalityName(code?: string | null) {
  return code && countryCodes.includes(code) ? countryNames.of(code) : undefined;
}

export function aliasFormatError(alias: string) {
  return /^[a-z0-9][a-z0-9_-]{2,19}$/i.test(alias.trim())
    ? "" : "Use 3–20 letters, numbers, hyphens or underscores. Start with a letter or number.";
}
