import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildPlacementDirective,
  detectInstructionLanguage,
  normalizeParsedAiInstruction,
  parseInstructionFallback,
} from './aiIntent';

describe('AI instruction parsing (Sinhala / Singlish / English)', () => {
  it('detects Sinhala script, Singlish, and English accurately', () => {
    assert.equal(detectInstructionLanguage('පසුබිම අයින් කරන්න'), 'sinhala');
    assert.equal(detectInstructionLanguage('Pitipasse loku karala danna.'), 'singlish');
    assert.equal(detectInstructionLanguage('Remove the background cleanly'), 'english');
  });

  it('handles "Me photo eka shirt ekata danna." as placement-only front', () => {
    const parsed = parseInstructionFallback('Me photo eka shirt ekata danna.', 'natural');
    assert.equal(parsed.detectedLanguage, 'singlish');
    assert.equal(parsed.requiresImageEdit, false);
    assert.equal(parsed.placement?.side, 'front');
    assert.equal(parsed.placement?.area, 'center_chest');
  });

  it('handles "Background eka ain karanna." as remove-bg image edit', () => {
    const parsed = parseInstructionFallback('Background eka ain karanna.', 'natural');
    assert.equal(parsed.detectedLanguage, 'singlish');
    assert.equal(parsed.requiresImageEdit, true);
    assert.equal(parsed.suggestedStyle, 'remove-bg');
    assert.ok(parsed.imageEditPrompt.toLowerCase().includes('background'));
  });

  it('handles "Pitipasse loku karala danna." as large full_back placement', () => {
    const parsed = parseInstructionFallback('Pitipasse loku karala danna.', 'natural');
    assert.equal(parsed.placement?.side, 'back');
    assert.equal(parsed.placement?.area, 'full_back');
    assert.equal(parsed.placement?.sizeLabel, 'Large');
  });

  it('handles "Issarahata podiyata danna." as small left_chest front placement', () => {
    const parsed = parseInstructionFallback('Issarahata podiyata danna.', 'natural');
    assert.equal(parsed.placement?.side, 'front');
    assert.equal(parsed.placement?.area, 'left_chest');
    assert.equal(parsed.placement?.sizeLabel, 'Small');
  });

  it('normalizes model JSON output safely and rejects invalid areas', () => {
    const out = normalizeParsedAiInstruction(
      {
        detectedLanguage: 'sinhala',
        requiresImageEdit: true,
        suggestedStyle: 'remove-bg',
        targetArea: 'full_back',
        sizePreference: 'large',
        imageEditPrompt: 'Isolate subject on pure white background.',
        explanation: 'Remove background and place big on the back.',
      },
      'පසුබිම අයින් කරලා පිටිපස්සේ ලොකුවට දාන්න',
      'natural',
    );
    assert.equal(out.detectedLanguage, 'sinhala');
    assert.equal(out.requiresImageEdit, true);
    assert.equal(out.placement?.area, 'full_back');
    assert.equal(out.placement?.scale >= 1.0, true);
    assert.equal(buildPlacementDirective('non_existent_zone', 'small'), null);
  });
});
