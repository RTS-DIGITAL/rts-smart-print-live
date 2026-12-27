export type StudioGuideKey =
  | 'fit_a4'
  | 'duplex_a4'
  | 'half_a4'
  | 'id_card'
  | 'passport_4'
  | 'passport_8'
  | 'pin_crop'
  | 'save_crop';

const STUDIO_GUIDES: Record<StudioGuideKey, { en: string; ml: string }> = {
  fit_a4: {
    en: 'Full A4 sheet selected. Fits one page on A4.',
    ml: 'ഫുൾ A4 ഷീറ്റ് തിരഞ്ഞെടുത്തു. ഒരു പേജ് A4-ൽ വരും.',
  },
  duplex_a4: {
    en: 'Front and back A4 selected for two-sided printing.',
    ml: 'രണ്ട് വശങ്ങളുള്ള പ്രിന്റിംഗിനായി ഫ്രണ്ട് ആൻഡ് ബാക്ക് A4 തിരഞ്ഞെടുത്തു.',
  },
  half_a4: {
    en: 'Two photos on one A4 layout selected.',
    ml: 'ഒരു A4 ഷീറ്റിൽ രണ്ട് ഫോട്ടോ വരുന്ന ലേഔട്ട് തിരഞ്ഞെടുത്തു.',
  },
  id_card: {
    en: 'ID card two-in-one layout selected.',
    ml: 'ഐഡി കാർഡ് ലേഔട്ട് തിരഞ്ഞെടുത്തു.',
  },
  passport_4: {
    en: 'Four passport photos layout selected.',
    ml: 'നാല് പാസ്‌പോർട്ട് ഫോട്ടോ ലേഔട്ട് തിരഞ്ഞെടുത്തു.',
  },
  passport_8: {
    en: 'Eight passport photos layout selected.',
    ml: 'എട്ട് പാസ്‌പോർട്ട് ഫോട്ടോ ലേഔട്ട് തിരഞ്ഞെടുത്തു.',
  },
  pin_crop: {
    en: 'Pin crop enabled. Drag the four corners to straighten.',
    ml: 'പിൻ ക്രോപ്പ് ഓൺ ചെയ്തു. നാല് മൂലകളും വലിച്ച് നേരെയാക്കുക.',
  },
  save_crop: {
    en: 'Crop saved. Check the A4 preview below.',
    ml: 'ക്രോപ്പ് സേവ് ചെയ്തു. താഴെയുള്ള പ്രിവ്യൂ പരിശോധിക്കുക.',
  },
};

export function speakStudioGuide(
  key: StudioGuideKey,
  lang: VoiceLang,
  enabled: boolean
) {
  if (!enabled) return;
  const g = STUDIO_GUIDES[key];
  speakTextWithFallback(g.en, g.ml, lang, { fallbackChimeIfNoMl: true });
}
 
