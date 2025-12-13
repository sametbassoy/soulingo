import { GeminiService } from "./services/geminiService";

export const blobToBase64 = (blob: Blob): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = reader.result as string;
      const base64 = result.split(',')[1];
      resolve(base64);
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
};

// Global AudioContext
let audioCtx: AudioContext | null = null;
let currentSource: AudioBufferSourceNode | null = null;
let audioAnalyser: AnalyserNode | null = null;

export const initAudio = () => {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
  }
  // Ensure we have an analyser
  if (!audioAnalyser) {
    audioAnalyser = audioCtx.createAnalyser();
    audioAnalyser.fftSize = 256;
    audioAnalyser.smoothingTimeConstant = 0.5; // Smoother mouth movement
  }
  return audioCtx;
};

export const getAudioAnalyser = () => {
  // Try to init if missing
  if (!audioAnalyser) initAudio();
  return audioAnalyser;
};

// Helper to decode Base64 string to Uint8Array
function decodeBase64(base64: string): Uint8Array {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

// Helper to decode raw PCM data (16-bit, 24kHz, Mono) into an AudioBuffer
async function decodeRawPCM(
  data: Uint8Array,
  ctx: AudioContext,
  sampleRate: number = 24000,
  numChannels: number = 1,
): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      // Convert 16-bit integer (-32768 to 32767) to float (-1.0 to 1.0)
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
}

export const playGeminiAudio = async (base64Audio: string) => {
  const ctx = initAudio();
  if (ctx.state === 'suspended') await ctx.resume();
  
  // Stop previous if playing
  if (currentSource) {
    try { currentSource.stop(); } catch(e) {}
  }

  // Ensure analyser exists
  if (!audioAnalyser) {
    audioAnalyser = ctx.createAnalyser();
    audioAnalyser.fftSize = 256;
  }

  try {
    // 1. Decode Base64 to Raw Bytes
    const rawBytes = decodeBase64(base64Audio);

    // 2. Decode Raw PCM to AudioBuffer manually
    // Gemini TTS Output: 24kHz, 1 Channel, 16-bit PCM
    const audioBuffer = await decodeRawPCM(rawBytes, ctx, 24000, 1);
    
    const source = ctx.createBufferSource();
    source.buffer = audioBuffer;
    
    // Connect: Source -> Analyser -> Destination (Speakers)
    source.connect(audioAnalyser);
    audioAnalyser.connect(ctx.destination);
    
    currentSource = source;
    source.start(0);

    return new Promise<void>((resolve) => {
      source.onended = () => resolve();
    });
  } catch (e) {
    console.error("Audio Decode Error:", e);
  }
};

export const speakText = async (text: string) => {
  if(!text) return;
  try {
    const base64Audio = await GeminiService.textToSpeech(text);
    await playGeminiAudio(base64Audio);
  } catch (e) {
    console.error("Speech failed", e);
  }
};