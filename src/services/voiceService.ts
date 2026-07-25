// Voice Service wrapping browser SpeechSynthesis and SpeechRecognition APIs

class VoiceService {
  private synth: SpeechSynthesis | null = typeof window !== 'undefined' ? window.speechSynthesis : null;
  private recognition: any = null;
  private isListeningActive = false;

  constructor() {
    if (typeof window !== 'undefined') {
      const SpeechRecognition =
        (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (SpeechRecognition) {
        this.recognition = new SpeechRecognition();
        this.recognition.continuous = true;
        this.recognition.interimResults = false;
        this.recognition.lang = 'en-US';
      }
    }
  }

  isSpeechSupported(): boolean {
    return this.synth !== null;
  }

  isVoiceCommandsSupported(): boolean {
    return this.recognition !== null;
  }

  /**
   * Speak a text string aloud using SpeechSynthesis
   */
  speak(text: string, onEnd?: () => void): void {
    if (!this.synth) return;

    this.stopSpeaking(); // Cancel ongoing voice speaking

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 1.0;
    utterance.pitch = 1.0;
    
    if (onEnd) {
      utterance.onend = () => {
        onEnd();
      };
      utterance.onerror = () => {
        onEnd();
      };
    }

    this.synth.speak(utterance);
  }

  /**
   * Stop speaking immediately
   */
  stopSpeaking(): void {
    if (this.synth) {
      this.synth.cancel();
    }
  }

  /**
   * Starts listening to user commands and answers
   */
  startListening(
    onCommandParsed: (command: string) => void,
    onStatusChange?: (status: 'listening' | 'idle' | 'error') => void
  ): void {
    if (!this.recognition || this.isListeningActive) return;

    this.isListeningActive = true;
    if (onStatusChange) onStatusChange('listening');

    this.recognition.onresult = (event: any) => {
      const lastIndex = event.results.length - 1;
      const speechText = event.results[lastIndex][0].transcript.trim().toLowerCase();
      console.log('Voice heard text:', speechText);
      onCommandParsed(speechText);
    };

    this.recognition.onerror = (event: any) => {
      console.error('Speech recognition error:', event.error);
      this.isListeningActive = false;
      if (onStatusChange) onStatusChange('error');
    };

    this.recognition.onend = () => {
      this.isListeningActive = false;
      if (onStatusChange) onStatusChange('idle');
    };

    try {
      this.recognition.start();
    } catch (e) {
      console.error('Failed to start speech recognition:', e);
      this.isListeningActive = false;
      if (onStatusChange) onStatusChange('error');
    }
  }

  /**
   * Stops listening
   */
  stopListening(): void {
    if (!this.recognition || !this.isListeningActive) return;
    try {
      this.recognition.stop();
    } catch (e) {
      console.error('Failed to stop speech recognition:', e);
    }
    this.isListeningActive = false;
  }

  /**
   * Helper to parse speech transcripts into structured quiz actions
   */
  parseCommand(transcript: string): 'next' | 'repeat' | 'pause' | 'resume' | 'a' | 'b' | 'c' | 'd' | 'true' | 'false' | 'unknown' {
    const text = transcript.toLowerCase();
    
    if (text.includes('next') || text.includes('forward') || text.includes('skip')) {
      return 'next';
    }
    if (text.includes('repeat') || text.includes('say again') || text.includes('read again')) {
      return 'repeat';
    }
    if (text.includes('pause') || text.includes('stop listening')) {
      return 'pause';
    }
    if (text.includes('resume') || text.includes('start again')) {
      return 'resume';
    }
    
    // Answers for MCQ
    if (text === 'option a' || text === 'choice a' || text === 'a' || text === 'alpha') {
      return 'a';
    }
    if (text === 'option b' || text === 'choice b' || text === 'b' || text === 'beta') {
      return 'b';
    }
    if (text === 'option c' || text === 'choice c' || text === 'c' || text === 'charlie') {
      return 'c';
    }
    if (text === 'option d' || text === 'choice d' || text === 'd' || text === 'delta') {
      return 'd';
    }

    // Answers for True/False
    if (text === 'true' || text === 'correct' || text === 'yes') {
      return 'true';
    }
    if (text === 'false' || text === 'incorrect' || text === 'no') {
      return 'false';
    }

    return 'unknown';
  }
}

export const voiceService = new VoiceService();
