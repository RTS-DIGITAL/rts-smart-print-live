export type VoiceLang = 'en' | 'ml';

export type KioskVoiceCue =
  | 'welcome'
  | 'pick_file'
  | 'file_uploaded'
  | 'crop_saved'
  | 'confirm_order'
  | 'pay_upi'
  | 'pay_cash'
  | 'payment_confirmed';

const KIOSK_CUE_TEXT: Record<KioskVoiceCue, { en: string; ml: string }> = {
  welcome: {
    en: 'Welcome. Please choose what you want to print.',
    ml: 'സ്വാഗതം. പ്രിന്റ് ചെയ്യേണ്ടത് തിരഞ്ഞെടുക്കുക.',
  },
  pick_file: {
    en: 'Please select your file to upload.',
    ml: 'അപ്‌ലോഡ് ചെയ്യാനുള്ള ഫയൽ തിരഞ്ഞെടുക്കുക.',
  },
  file_uploaded: {
    en: 'File uploaded. Check layout, copies, and color.',
    ml: 'ഫയൽ അപ്‌ലോഡ് ചെയ്തു. കോപ്പിയും കളറും പരിശോധിക്കുക.',
  },
  crop_saved: {
    en: 'Crop saved. Check the preview.',
    ml: 'ക്രോപ്പ് സേവ് ചെയ്തു. പ്രിവ്യൂ കാണുക.',
  },
  confirm_order: {
    en: 'Please confirm your pages, copies, and total amount.',
    ml: 'പേജുകളും തുകയും ഉറപ്പാക്കുക.',
  },
  pay_upi: {
    en: 'Please complete your UPI payment.',
    ml: 'ദയവായി UPI പേയ്‌മെന്റ് പൂർത്തിയാക്കുക.',
  },
  pay_cash: {
    en: 'Order received. Please pay cash at the counter.',
    ml: 'ഓർഡർ ലഭിച്ചു. കൗണ്ടറിൽ ക്യാഷ് നൽകുക.',
  },
  payment_confirmed: {
    en: 'Payment confirmed. Your order is sent for printing.',
    ml: 'പേയ്‌മെന്റ് ഉറപ്പായി. ഓർഡർ പ്രിന്റിംഗിലേക്ക് അയച്ചു.',
  },
};

export function hasMalayalamVoice(): boolean {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return false;
  return window
    .speechSynthesis
    .getVoices()
    .some((v) => v.lang.toLowerCase().startsWith('ml'));
}

function playSoftChime() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(784, ctx.currentTime);
    gain.gain.setValueAtTime(0.14, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.25);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.25);
  } catch {
    // Ignore audio block
  }
}

export function speakTextWithFallback(
  textEn: string,
  textMl: string,
  lang: VoiceLang,
  options?: { fallbackChimeIfNoMl?: boolean }
) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;

  const voices = window.speechSynthesis.getVoices();
  const mlVoice = voices.find((v) => v.lang.toLowerCase().startsWith('ml'));
  const enVoice =
    voices.find((v) => v.lang.toLowerCase() === 'en-in') ||
    voices.find((v) => v.lang.toLowerCase().startsWith('en'));

  let phrase = textEn;
  let chosenVoice = enVoice;

  if (lang === 'ml') {
    if (mlVoice) {
      phrase = textMl;
      chosenVoice = mlVoice;
    } else if (options?.fallbackChimeIfNoMl) {
      playSoftChime();
    }
  }

  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(phrase);
    if (chosenVoice) {
      utter.voice = chosenVoice;
      utter.lang = chosenVoice.lang;
    } else {
      utter.lang = 'en-IN';
    }
    utter.rate = 0.96;
    window.speechSynthesis.speak(utter);
  } catch {
    // Ignore TTS error
  }
}

export function speakKioskCue(cue: KioskVoiceCue, lang: VoiceLang) {
  const entry = KIOSK_CUE_TEXT[cue];
  speakTextWithFallback(entry.en, entry.ml, lang, { fallbackChimeIfNoMl: true });
}

export function speakPrintReadyOnce(
  orderNumber: string,
  lang: VoiceLang,
  announcedMapRef: { current: Record<string, boolean> },
  orderKey: string
) {
  if (announcedMapRef.current[orderKey]) return;
  announcedMapRef.current[orderKey] = true;

  speakTextWithFallback(
    `Your print is ready. Please collect order ${orderNumber} from the counter.`,
    `നിങ്ങളുടെ പ്രിന്റ് തയ്യാറാണ്. ഓർഡർ ${orderNumber} കൗണ്ടറിൽ നിന്ന് എടുക്കുക.`,
    lang,
    { fallbackChimeIfNoMl: true }
  );
}
