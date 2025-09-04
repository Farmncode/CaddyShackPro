import fetch from 'node-fetch';

interface ElevenLabsVoice {
  voice_id: string;
  name: string;
  description: string;
  category: string;
}

interface VoiceSettings {
  stability: number;
  similarity_boost: number;
  style?: number;
  use_speaker_boost?: boolean;
}

export class ElevenLabsService {
  private apiKey: string;
  private baseUrl = 'https://api.elevenlabs.io/v1';

  constructor() {
    this.apiKey = process.env.ELEVENLABS_API_KEY!;
    if (!this.apiKey) {
      throw new Error('ELEVENLABS_API_KEY environment variable is required');
    }
  }

  // Professional sports commentator voices with specific characteristics
  private getCommentatorVoices(): ElevenLabsVoice[] {
    return [
      {
        voice_id: 'pNInz6obpgDQGcFmaJgB', // Adam - Professional, authoritative
        name: 'Bob Costas Style',
        description: 'Sophisticated, articulate sports broadcaster with decades of experience',
        category: 'professional'
      },
      {
        voice_id: 'EXAVITQu4vr4xnSDxMaL', // Bella - Warm, engaging  
        name: 'David Feherty Style', 
        description: 'Witty Irish commentator with humor and golf expertise',
        category: 'personality'
      },
      {
        voice_id: 'VR6AewLTigWG4xSOukaG', // Arnold - Deep, commanding
        name: 'Classic Tournament',
        description: 'Deep, commanding voice perfect for major championship moments',
        category: 'traditional'
      },
      {
        voice_id: 'TxGEqnHWrfWFTfGW9XjX', // Josh - Smooth, professional
        name: 'Modern Analyst',
        description: 'Contemporary sports analyst with technical precision',
        category: 'analytical'
      },
      {
        voice_id: 'pMsXgVXv3BLzUgSXRplE', // Serena - Enthusiastic
        name: 'Enthusiastic Play-by-Play',
        description: 'High-energy commentary for exciting golf moments',
        category: 'energetic'
      }
    ];
  }

  // Get optimal voice settings for sports commentary
  private getCommentarySettings(voiceStyle: string): VoiceSettings {
    const baseSettings = {
      stability: 0.75,
      similarity_boost: 0.8,
      use_speaker_boost: true
    };

    switch (voiceStyle) {
      case 'Bob Costas Style':
        return {
          ...baseSettings,
          stability: 0.85, // Very stable for professional delivery
          similarity_boost: 0.85,
          style: 0.3 // Measured, authoritative
        };
      case 'David Feherty Style':
        return {
          ...baseSettings,
          stability: 0.65, // More dynamic for personality
          similarity_boost: 0.75,
          style: 0.6 // More expressive and animated
        };
      case 'Classic Tournament':
        return {
          ...baseSettings,
          stability: 0.9, // Very controlled for gravitas
          similarity_boost: 0.9,
          style: 0.2 // Serious, traditional
        };
      default:
        return baseSettings;
    }
  }

  // Generate speech for golf commentary
  async generateSpeech(text: string, voiceId: string, voiceStyle: string = 'Bob Costas Style'): Promise<Buffer> {
    try {
      const settings = this.getCommentarySettings(voiceStyle);
      
      const response = await fetch(`${this.baseUrl}/text-to-speech/${voiceId}`, {
        method: 'POST',
        headers: {
          'Accept': 'audio/mpeg',
          'Content-Type': 'application/json',
          'xi-api-key': this.apiKey
        },
        body: JSON.stringify({
          text: text,
          model_id: 'eleven_multilingual_v2', // Best quality model
          voice_settings: settings
        })
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`ElevenLabs API error: ${response.status} - ${errorText}`);
      }

      return Buffer.from(await response.arrayBuffer());
    } catch (error) {
      console.error('ElevenLabs speech generation error:', error);
      throw error;
    }
  }

  // Preview a voice with sample golf commentary
  async previewVoice(voiceId: string, voiceStyle: string): Promise<Buffer> {
    const sampleCommentary = this.getSampleCommentary(voiceStyle);
    return this.generateSpeech(sampleCommentary, voiceId, voiceStyle);
  }

  // Get sample commentary text for voice previews
  private getSampleCommentary(voiceStyle: string): string {
    switch (voiceStyle) {
      case 'Bob Costas Style':
        return "Welcome to the 18th tee, where precision and nerves of steel will determine the champion. This is what golf is all about.";
      case 'David Feherty Style':
        return "Now that's a shot that would make a priest swear! Absolutely magnificent golf from our player here.";
      case 'Classic Tournament':
        return "Under the pressure of championship golf, we see true character revealed. This moment will define legacies.";
      case 'Modern Analyst':
        return "The wind is quartering from the southwest at twelve miles per hour. Club selection will be critical here.";
      case 'Enthusiastic Play-by-Play':
        return "OH MY GOODNESS! Did you see that shot?! That ball is tracking straight for the pin!";
      default:
        return "Your ball is positioned perfectly for the next shot. Let's analyze the best approach to the green.";
    }
  }

  // Get available commentator voices
  getAvailableVoices(): any[] {
    const voices = this.getCommentatorVoices();
    return voices.map(voice => ({
      id: voice.voice_id,
      name: voice.name,
      description: voice.description,
      style: voice.category,
      preview: this.getSampleCommentary(voice.name)
    }));
  }

  // Generate AI caddy advice with professional commentary style
  async generateCaddyCommentary(
    advice: string, 
    voiceId: string, 
    voiceStyle: string = 'Bob Costas Style',
    situation: 'approach' | 'putt' | 'tee' | 'analysis' = 'analysis'
  ): Promise<Buffer> {
    let styledAdvice = this.styleAdviceForCommentary(advice, voiceStyle, situation);
    return this.generateSpeech(styledAdvice, voiceId, voiceStyle);
  }

  // Style advice text to match commentator personality
  private styleAdviceForCommentary(advice: string, voiceStyle: string, situation: string): string {
    switch (voiceStyle) {
      case 'Bob Costas Style':
        return `${this.getCostasPreamble(situation)} ${advice}`;
      case 'David Feherty Style':
        return `${this.getFehertypPreamble(situation)} ${advice}`;
      case 'Classic Tournament':
        return `In championship golf, ${advice.toLowerCase()}`;
      case 'Modern Analyst':
        return `From a technical standpoint, ${advice.toLowerCase()}`;
      case 'Enthusiastic Play-by-Play':
        return `Here we go! ${advice}`;
      default:
        return advice;
    }
  }

  private getCostasPreamble(situation: string): string {
    const preambles: Record<string, string> = {
      approach: "As we survey this approach shot,",
      putt: "Standing over this critical putt,",
      tee: "From the championship tee,",
      analysis: "In analyzing this situation,"
    };
    return preambles[situation] || preambles.analysis;
  }

  private getFehertypPreamble(situation: string): string {
    const preambles: Record<string, string> = {
      approach: "Right then, looking at this approach,",
      putt: "Now here's a putt that'll test the nerves,",
      tee: "From the tee box, we've got ourselves a proper challenge,",
      analysis: "Well now, let's have a look at this,"
    };
    return preambles[situation] || preambles.analysis;
  }
}

export const elevenLabsService = new ElevenLabsService();