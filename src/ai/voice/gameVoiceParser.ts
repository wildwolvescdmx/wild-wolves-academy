// ============================================================
// Wild Wolves CDMX — Game Voice Command Parser (es-MX)
// Hands-free voice tagger: parses short natural phrases
// "canasta 7 asistencia 4", "triple 11", "fallo 9", "falta 7", "viola 4", "rebote 23"
// ============================================================

export type ParsedGameActionType = 
  | 'two_make' 
  | 'three_make' 
  | 'one_ft_make' 
  | 'shot_miss' 
  | 'assist' 
  | 'rebound' 
  | 'steal' 
  | 'foul' 
  | 'turnover' 
  | 'rival_score';

export interface ParsedGameVoiceCommand {
  rawTranscript: string;
  action: ParsedGameActionType;
  primaryJerseyNumber: number | null;
  secondaryJerseyNumber?: number | null;
  confirmationSpanish: string;
}

export class GameVoiceParser {
  private recognition: any = null;
  private isListening: boolean = false;
  private onCommandCallback: ((cmd: ParsedGameVoiceCommand) => void) | null = null;

  public isSupported(): boolean {
    if (typeof window === 'undefined') return false;
    return 'SpeechRecognition' in window || 'webkitSpeechRecognition' in window;
  }

  public start(onCommand: (cmd: ParsedGameVoiceCommand) => void): boolean {
    if (this.isListening) return true;
    if (!this.isSupported()) return false;

    try {
      const SpeechRecognitionClass = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      this.recognition = new SpeechRecognitionClass();
      this.recognition.lang = 'es-MX';
      this.recognition.continuous = true;
      this.recognition.interimResults = false;
      this.recognition.maxAlternatives = 1;

      this.onCommandCallback = onCommand;

      this.recognition.onresult = (event: any) => {
        const lastResult = event.results[event.results.length - 1];
        if (lastResult.isFinal) {
          const transcript = lastResult[0].transcript.toLowerCase().trim();
          const parsed = this.parseTranscript(transcript);
          if (parsed && this.onCommandCallback) {
            this.onCommandCallback(parsed);
          }
        }
      };

      this.recognition.onerror = (e: any) => {
        if (e.error !== 'no-speech') {
          console.warn('GameVoiceParser speech recognition error:', e.error);
        }
      };

      this.recognition.onend = () => {
        // Auto-restart if still flagged as listening
        if (this.isListening && this.recognition) {
          try {
            this.recognition.start();
          } catch (e) {}
        }
      };

      this.recognition.start();
      this.isListening = true;
      return true;
    } catch (err) {
      console.warn('Could not start GameVoiceParser:', err);
      this.isListening = false;
      return false;
    }
  }

  public stop(): void {
    this.isListening = false;
    if (this.recognition) {
      try {
        this.recognition.stop();
      } catch (e) {}
      this.recognition = null;
    }
  }

  public getIsListening(): boolean {
    return this.isListening;
  }

  /**
   * Parse natural Mexican Spanish basketball phrases
   */
  public parseTranscript(raw: string): ParsedGameVoiceCommand | null {
    const text = raw.toLowerCase();

    // Helper to extract numbers from string
    const extractNumbers = (str: string): number[] => {
      const wordMap: Record<string, number> = {
        cero: 0, uno: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5,
        seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10,
        once: 11, doce: 12, trece: 13, catorce: 14, quince: 15,
        dieciséis: 16, diecisiete: 17, dieciocho: 18, diecinueve: 19, veinte: 20,
        veintiuno: 21, veintidós: 22, veintitrés: 23, veinticuatro: 24, veinticinco: 25,
      };

      const nums: number[] = [];
      const tokens = str.replace(/[#,-]/g, ' ').split(/\s+/);

      for (const tok of tokens) {
        if (/^\d+$/.test(tok)) {
          nums.push(parseInt(tok, 10));
        } else if (wordMap[tok] !== undefined) {
          nums.push(wordMap[tok]);
        }
      }
      return nums;
    };

    const numbers = extractNumbers(text);
    const primaryJersey = numbers.length > 0 ? numbers[0] : null;
    const secondaryJersey = numbers.length > 1 ? numbers[1] : null;

    // Pattern 1: Triple (#)
    if (text.includes('triple') || text.includes('tres puntos')) {
      return {
        rawTranscript: raw,
        action: 'three_make',
        primaryJerseyNumber: primaryJersey,
        confirmationSpanish: primaryJersey !== null ? `Triple encestado por #${primaryJersey}` : 'Triple encestado',
      };
    }

    // Pattern 2: Canasta con Asistencia ("canasta 7 asistencia 4")
    if ((text.includes('canasta') || text.includes('doble') || text.includes('dos puntos')) && text.includes('asist')) {
      return {
        rawTranscript: raw,
        action: 'two_make',
        primaryJerseyNumber: primaryJersey,
        secondaryJerseyNumber: secondaryJersey,
        confirmationSpanish: `Canasta #${primaryJersey || ''} con asistencia de #${secondaryJersey || ''}`,
      };
    }

    // Pattern 3: Canasta simple / Doble (#)
    if (text.includes('canasta') || text.includes('doble') || text.includes('enceste') || text.includes('dos')) {
      return {
        rawTranscript: raw,
        action: 'two_make',
        primaryJerseyNumber: primaryJersey,
        confirmationSpanish: primaryJersey !== null ? `Canasta de #${primaryJersey}` : 'Canasta anotada',
      };
    }

    // Pattern 4: Tiro Libre (#)
    if (text.includes('tiro libre') || text.includes('libre')) {
      return {
        rawTranscript: raw,
        action: 'one_ft_make',
        primaryJerseyNumber: primaryJersey,
        confirmationSpanish: primaryJersey !== null ? `Tiro libre de #${primaryJersey}` : 'Tiro libre anotado',
      };
    }

    // Pattern 5: Fallo / Tiro fallado (#)
    if (text.includes('fallo') || text.includes('falló') || text.includes('erró') || text.includes('tiro fallado')) {
      return {
        rawTranscript: raw,
        action: 'shot_miss',
        primaryJerseyNumber: primaryJersey,
        confirmationSpanish: primaryJersey !== null ? `Fallo de #${primaryJersey}` : 'Tiro fallado registrado',
      };
    }

    // Pattern 6: Asistencia (#)
    if (text.includes('asist') || text.includes('pase')) {
      return {
        rawTranscript: raw,
        action: 'assist',
        primaryJerseyNumber: primaryJersey,
        confirmationSpanish: primaryJersey !== null ? `Asistencia de #${primaryJersey}` : 'Asistencia registrada',
      };
    }

    // Pattern 7: Rebote (#)
    if (text.includes('rebote') || text.includes('tabla')) {
      return {
        rawTranscript: raw,
        action: 'rebound',
        primaryJerseyNumber: primaryJersey,
        confirmationSpanish: primaryJersey !== null ? `Rebote de #${primaryJersey}` : 'Rebote registrado',
      };
    }

    // Pattern 8: Robo / Recuperación (#)
    if (text.includes('robo') || text.includes('robó') || text.includes('recuper')) {
      return {
        rawTranscript: raw,
        action: 'steal',
        primaryJerseyNumber: primaryJersey,
        confirmationSpanish: primaryJersey !== null ? `Robo de #${primaryJersey}` : 'Robo registrado',
      };
    }

    // Pattern 9: Falta / Foul (#)
    if (text.includes('falta') || text.includes('foul')) {
      return {
        rawTranscript: raw,
        action: 'foul',
        primaryJerseyNumber: primaryJersey,
        confirmationSpanish: primaryJersey !== null ? `Falta cometida por #${primaryJersey}` : 'Falta registrada',
      };
    }

    // Pattern 10: Violación / Pérdida / Pasos / Doble bote (#)
    if (
      text.includes('viola') || 
      text.includes('pasos') || 
      text.includes('doble bote') || 
      text.includes('3 segundos') || 
      text.includes('pérdida') || 
      text.includes('linea') || 
      text.includes('línea')
    ) {
      return {
        rawTranscript: raw,
        action: 'turnover',
        primaryJerseyNumber: primaryJersey,
        confirmationSpanish: primaryJersey !== null ? `Violación de #${primaryJersey}` : 'Violación registrada',
      };
    }

    // Pattern 11: Rival anotó
    if (text.includes('rival') || text.includes('ellos') || text.includes('canasta en contra')) {
      return {
        rawTranscript: raw,
        action: 'rival_score',
        primaryJerseyNumber: null,
        confirmationSpanish: 'Puntos del rival anotados',
      };
    }

    return null;
  }
}

export const gameVoiceParser = new GameVoiceParser();
