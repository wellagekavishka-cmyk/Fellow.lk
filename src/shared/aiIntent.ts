import { getPrintAreaSpec } from './pricing';
import type { GarmentSide, PrintAreaId } from './types';

export type InstructionLanguage = 'sinhala' | 'singlish' | 'english';

export interface AiPlacementDirective {
  side: GarmentSide;
  area: PrintAreaId;
  x: number;
  y: number;
  scale: number;
  sizeLabel: 'Small' | 'Medium' | 'Large';
  areaLabel: string;
}

export interface ParsedAiInstruction {
  detectedLanguage: InstructionLanguage;
  requiresImageEdit: boolean;
  imageEditPrompt: string;
  suggestedStyle: string;
  placement: AiPlacementDirective | null;
  explanation: string;
}

const VALID_AREAS: PrintAreaId[] = [
  'left_chest',
  'right_chest',
  'center_chest',
  'upper_front',
  'lower_front',
  'full_front',
  'back_neck',
  'upper_back',
  'center_back',
  'lower_back',
  'full_back',
  'left_sleeve',
  'right_sleeve',
];

const VALID_STYLES = [
  'natural',
  'remove-bg',
  'streetwear',
  'bw',
  'poster',
  'comic',
  'logo',
  'enhance',
];

const SINHALA_SCRIPT_RE = /[\u0D80-\u0DFF]/;

const SINGLISH_WORDS_RE =
  /\b(eka|ekata|ekak|danna|karanna|karala|ain|pitipasse|pitipassa|issaraha|issarahata|loku|lokuwata|podi|podiyata|me|mage|eka|suda|kalu|hoda|lassana|wena|athan|atha|athe|hadanna|tika|tikak|shirt)\b/i;

export function detectInstructionLanguage(prompt: string): InstructionLanguage {
  if (SINHALA_SCRIPT_RE.test(prompt)) return 'sinhala';
  if (SINGLISH_WORDS_RE.test(prompt)) return 'singlish';
  return 'english';
}

export function buildPlacementDirective(
  areaInput?: string | null,
  sizeHint?: 'small' | 'medium' | 'large' | null,
): AiPlacementDirective | null {
  if (!areaInput) return null;
  const cleaned = areaInput.toLowerCase().trim() as PrintAreaId;
  if (!VALID_AREAS.includes(cleaned)) return null;
  const spec = getPrintAreaSpec(cleaned);

  let scale = spec.scale;
  let sizeLabel: 'Small' | 'Medium' | 'Large' = 'Medium';

  if (sizeHint === 'small') {
    sizeLabel = 'Small';
    scale = Math.max(0.28, Math.min(0.62, spec.scale * 0.68));
  } else if (sizeHint === 'large') {
    sizeLabel = 'Large';
    scale = Math.max(0.9, Math.min(1.42, Math.max(spec.scale, 1.05)));
  } else if (spec.id === 'left_chest' || spec.id === 'right_chest' || spec.id === 'back_neck') {
    sizeLabel = 'Small';
  } else if (spec.id === 'full_front' || spec.id === 'full_back') {
    sizeLabel = 'Large';
  }

  return {
    side: spec.side,
    area: spec.id,
    x: spec.x,
    y: spec.y,
    scale: Math.round(scale * 100) / 100,
    sizeLabel,
    areaLabel: spec.label,
  };
}

/**
 * Deterministic multilingual fallback parser for Sinhala, Singlish, and English
 * placement & background-removal cues. Used only for intent metadata (never fakes image edits).
 */
export function parseInstructionFallback(rawPrompt: string, selectedStyle = 'natural'): ParsedAiInstruction {
  const prompt = rawPrompt.trim();
  const lower = prompt.toLowerCase();
  const detectedLanguage = detectInstructionLanguage(prompt);

  const wantsBack =
    /pitipas|pitipassa|pitipasse|\bback\b|\brear\b|පිටිපස්ස|පසුපස/.test(lower);
  const wantsFront =
    /issara|issaraha|issarahata|\bfront\b|\bchest\b|ඉස්සරහ|ඉදිරිපස|පපුව/.test(lower);
  const wantsLeftSleeve =
    /left sleeve|wam ath|vam ath|වම් අත/.test(lower);
  const wantsRightSleeve =
    /right sleeve|dakunu ath|දකුණු අත/.test(lower);
  const wantsGenericSleeve =
    !wantsLeftSleeve && !wantsRightSleeve && /\bsleeve\b|athe|අතේ/.test(lower);

  const wantsLarge =
    /loku|big|large|huge|full[- ]?shirt|oversiz|all[- ]?over|ලොකු|මහත/.test(lower);
  const wantsSmall =
    /podi|small|mini|tiny|subtle|pocket|පොඩි|කුඩා/.test(lower);

  const wantsBgRemove =
    /(background|bg|පසුබිම).*(ain|remove|cut|erase|delete|clean|අයින්|ඉවත්|මකන්න)/.test(lower) ||
    /(remove|erase|cut out|strip|clear|transparent).*(background|bg)/.test(lower) ||
    /ain karanna|පසුබිම අයින්/.test(lower);

  const wantsStyleChange =
    /black and white|b&w|bw|monochrome|kalu suda|කළු සුදු|streetwear|comic|manga|anime|poster|logo|enhance|sharpen|hd|clear|quality|clean|bright|dark|neon|vintage|sketch|cartoon|edit|restyle|filter|colour|color|glow|paata|පාට|පැහැදිලි/.test(
      lower,
    );

  const explicitPresetStyle =
    selectedStyle !== 'natural' && VALID_STYLES.includes(selectedStyle);

  const wantsPlacementOnlyPhrase =
    /(me photo|this photo|image|pic).*(shirt|tee|t-shirt).*(danna|put|place|add|දාන්න)/.test(lower) ||
    wantsBack ||
    wantsFront ||
    wantsLeftSleeve ||
    wantsRightSleeve ||
    wantsGenericSleeve;

  let area: PrintAreaId | null = null;
  let sizeHint: 'small' | 'medium' | 'large' | null = null;

  if (wantsLarge) sizeHint = 'large';
  else if (wantsSmall) sizeHint = 'small';

  if (wantsLeftSleeve || wantsGenericSleeve) {
    area = 'left_sleeve';
  } else if (wantsRightSleeve) {
    area = 'right_sleeve';
  } else if (wantsBack) {
    area = wantsLarge ? 'full_back' : wantsSmall ? 'back_neck' : 'center_back';
  } else if (wantsFront) {
    area = wantsLarge ? 'full_front' : wantsSmall ? 'left_chest' : 'center_chest';
  } else if (wantsPlacementOnlyPhrase && !wantsBgRemove && !wantsStyleChange) {
    area = wantsLarge ? 'full_front' : wantsSmall ? 'left_chest' : 'center_chest';
  }

  const requiresImageEdit = Boolean(wantsBgRemove || wantsStyleChange || explicitPresetStyle);
  const suggestedStyle = wantsBgRemove
    ? 'remove-bg'
    : /black and white|b&w|bw|kalu suda|කළු සුදු/.test(lower)
      ? 'bw'
      : /comic|manga|anime/.test(lower)
        ? 'comic'
        : /poster/.test(lower)
          ? 'poster'
          : /logo/.test(lower)
            ? 'logo'
            : /enhance|sharpen|hd|quality|clear|පැහැදිලි/.test(lower)
              ? 'enhance'
              : VALID_STYLES.includes(selectedStyle)
                ? selectedStyle
                : 'natural';

  let imageEditPrompt = '';
  if (wantsBgRemove) {
    imageEditPrompt =
      'Remove the entire background cleanly and isolate the main subject on a pure solid flat white background with crisp edges ready for T-shirt DTG printing.';
  } else if (requiresImageEdit) {
    imageEditPrompt = prompt;
  }

  const placement = buildPlacementDirective(area, sizeHint);

  let explanation = '';
  if (requiresImageEdit && placement) {
    explanation = `Edit image (${suggestedStyle}) and place on ${placement.areaLabel} (${placement.sizeLabel}).`;
  } else if (requiresImageEdit) {
    explanation = `Edit image using ${suggestedStyle === 'natural' ? 'custom instruction' : suggestedStyle} style.`;
  } else if (placement) {
    explanation = `Apply photo directly to ${placement.areaLabel} (${placement.sizeLabel}) with no alteration.`;
  } else {
    explanation = 'Edit instruction ready.';
  }

  return {
    detectedLanguage,
    requiresImageEdit,
    imageEditPrompt,
    suggestedStyle,
    placement,
    explanation,
  };
}

/**
 * Validates and normalizes JSON returned by Gemini intent parsing.
 */
export function normalizeParsedAiInstruction(
  candidate: Record<string, unknown>,
  rawPrompt: string,
  selectedStyle = 'natural',
): ParsedAiInstruction {
  const fallback = parseInstructionFallback(rawPrompt, selectedStyle);

  const langRaw = String(candidate.detectedLanguage || '').toLowerCase();
  const detectedLanguage: InstructionLanguage =
    langRaw === 'sinhala' || langRaw === 'singlish' || langRaw === 'english'
      ? langRaw
      : fallback.detectedLanguage;

  const suggestedStyleRaw = String(candidate.suggestedStyle || '').toLowerCase().trim();
  const suggestedStyle = VALID_STYLES.includes(suggestedStyleRaw)
    ? suggestedStyleRaw
    : fallback.suggestedStyle;

  const reqEdit =
    typeof candidate.requiresImageEdit === 'boolean'
      ? candidate.requiresImageEdit
      : fallback.requiresImageEdit;

  // Honour an explicit non-natural preset button click from the UI as an edit request
  const requiresImageEdit = reqEdit || (selectedStyle !== 'natural' && VALID_STYLES.includes(selectedStyle));

  const areaCandidate = typeof candidate.targetArea === 'string' ? candidate.targetArea : null;
  const sizeCandidateRaw = typeof candidate.sizePreference === 'string' ? candidate.sizePreference.toLowerCase() : null;
  const sizeHint: 'small' | 'medium' | 'large' | null =
    sizeCandidateRaw === 'small' || sizeCandidateRaw === 'medium' || sizeCandidateRaw === 'large'
      ? sizeCandidateRaw
      : null;

  const placement =
    buildPlacementDirective(areaCandidate, sizeHint) || fallback.placement;

  const promptText =
    typeof candidate.imageEditPrompt === 'string' && candidate.imageEditPrompt.trim().length > 2
      ? candidate.imageEditPrompt.trim().slice(0, 500)
      : fallback.imageEditPrompt || rawPrompt.trim();

  const explanation =
    typeof candidate.explanation === 'string' && candidate.explanation.trim().length > 2
      ? candidate.explanation.trim().slice(0, 220)
      : fallback.explanation;

  return {
    detectedLanguage,
    requiresImageEdit,
    imageEditPrompt: requiresImageEdit ? promptText : '',
    suggestedStyle,
    placement,
    explanation,
  };
}
