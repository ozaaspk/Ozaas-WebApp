let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new AudioCtx();
  }
  if (sharedAudioCtx.state === 'suspended') {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

/**
 * Tactile pop + upward whoosh played the instant "Add to Cart" is pressed.
 */
export function playAddToCartSound(): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;

    const popOsc = ctx.createOscillator();
    const popGain = ctx.createGain();
    popOsc.type = 'sine';
    popOsc.frequency.setValueAtTime(340, now);
    popOsc.frequency.exponentialRampToValueAtTime(760, now + 0.085);
    popGain.gain.setValueAtTime(0.001, now);
    popGain.gain.linearRampToValueAtTime(0.12, now + 0.012);
    popGain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    popOsc.connect(popGain);
    popGain.connect(ctx.destination);
    popOsc.start(now);
    popOsc.stop(now + 0.12);
  } catch {
    // Ignore audio context restrictions
  }
}

/**
 * Crisp two-note landing chime played as the flying product drops into the cart icon.
 */
export function playCartImpactSound(): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;

    const note1 = ctx.createOscillator();
    const gain1 = ctx.createGain();
    note1.type = 'triangle';
    note1.frequency.setValueAtTime(783.99, now); // G5
    gain1.gain.setValueAtTime(0.001, now);
    gain1.gain.linearRampToValueAtTime(0.11, now + 0.014);
    gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    note1.connect(gain1);
    gain1.connect(ctx.destination);
    note1.start(now);
    note1.stop(now + 0.13);

    const note2 = ctx.createOscillator();
    const gain2 = ctx.createGain();
    note2.type = 'sine';
    note2.frequency.setValueAtTime(1174.66, now + 0.055); // D6
    gain2.gain.setValueAtTime(0.001, now + 0.055);
    gain2.gain.linearRampToValueAtTime(0.12, now + 0.07);
    gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    note2.connect(gain2);
    gain2.connect(ctx.destination);
    note2.start(now + 0.055);
    note2.stop(now + 0.25);
  } catch {
    // Ignore audio context restrictions
  }
}
