interface VoiceOption {
  id: string;
  name: string;
  description: string;
  style: string;
  preview: string;
}

interface CommentaryRequest {
  text: string;
  voiceId: string;
  situation: 'good_shot' | 'bad_shot' | 'putt' | 'tee_shot' | 'approach' | 'general';
}

interface CommentaryResponse {
  audioUrl?: string;
  text: string;
  voiceUsed: string;
  duration?: number;
}

export class ElevenLabsService {
  private apiKey: string;
  private baseUrl = 'https://api.elevenlabs.io/v1';

  constructor() {
    this.apiKey = process.env.ELEVENLABS_API_KEY || '';
  }

  getAvailableVoices(): VoiceOption[] {
    return [
      {
        id: 'professional',
        name: 'The Professional',
        description: 'Calm, analytical commentary like a seasoned golf commentator',
        style: 'Professional Tournament Commentary',
        preview: 'Excellent approach shot there, landing softly just 8 feet from the pin.'
      },
      {
        id: 'enthusiastic',
        name: 'The Enthusiast', 
        description: 'High-energy, exciting commentary that gets you pumped',
        style: 'High-Energy Sports Commentary',
        preview: 'OH MY! What an incredible shot! That ball is tracking straight for the flag!'
      },
      {
        id: 'motivational',
        name: 'The Coach',
        description: 'Encouraging, supportive commentary to boost confidence',
        style: 'Motivational Golf Coach',
        preview: 'Great swing tempo there! Trust your instincts and let it fly!'
      },
      {
        id: 'humorous',
        name: 'The Comedian',
        description: 'Light-hearted, funny commentary to keep things entertaining',
        style: 'Comedy Golf Commentary',
        preview: 'Well, that ball decided to take the scenic route to the green!'
      },
      {
        id: 'zen',
        name: 'The Zen Master',
        description: 'Peaceful, mindful commentary for mental focus',
        style: 'Zen Golf Philosophy',
        preview: 'Breathe deeply. Feel the connection between mind, body, and club.'
      },
      {
        id: 'british',
        name: 'The Brit',
        description: 'Classic British golf commentary with proper accent',
        style: 'British Golf Commentary',
        preview: 'Absolutely brilliant shot there, old chap! Right on target!'
      }
    ];
  }

  async generateCommentary(request: CommentaryRequest): Promise<CommentaryResponse> {
    if (!this.apiKey) {
      // Return mock commentary when API key is not available
      return this.getMockCommentary(request);
    }

    try {
      // In production, this would use ElevenLabs API
      // For now, return generated text with simulated audio
      const commentary = this.generateContextualCommentary(request);
      
      return {
        text: commentary,
        voiceUsed: request.voiceId,
        duration: Math.ceil(commentary.length / 10), // Rough estimate
        audioUrl: undefined // Would contain actual audio URL from ElevenLabs
      };

    } catch (error) {
      console.error('ElevenLabs API Error:', error);
      return this.getMockCommentary(request);
    }
  }

  private generateContextualCommentary(request: CommentaryRequest): string {
    const voice = this.getAvailableVoices().find(v => v.id === request.voiceId);
    const voiceName = voice?.name || 'The Professional';

    const commentaryTemplates = {
      good_shot: {
        professional: [
          'Excellent execution there! That shot is tracking beautifully toward the target.',
          'Superb ball striking. The flight path looks perfect from this angle.',
          'Outstanding approach. You can see the confidence in that swing.',
        ],
        enthusiastic: [
          'YES! What a shot! That ball is absolutely flying toward the pin!',
          'INCREDIBLE! Look at that ball flight - it\'s a thing of beauty!',
          'BOOM! That\'s how you strike a golf ball! Magnificent!',
        ],
        motivational: [
          'That\'s the shot we\'ve been working on! Great job staying committed!',
          'Perfect! You trusted your swing and it paid off beautifully!',
          'Excellent! That\'s what happens when you stay confident and committed!',
        ],
        humorous: [
          'Well, would you look at that! The ball actually went where you aimed it!',
          'That ball must have GPS because it\'s heading straight for the target!',
          'I think that ball just asked for directions and found the pin!',
        ],
        zen: [
          'Perfect harmony between intention and execution. Well done.',
          'The ball flows naturally toward its destination, like water finding the sea.',
          'Mind, body, and club working as one. This is golf at its purest.',
        ],
        british: [
          'Absolutely smashing shot there! Right on the money, I\'d say!',
          'Brilliant execution, old sport! That\'s how it\'s done!',
          'Cracking shot! The ball\'s heading straight for the flag!',
        ]
      },
      bad_shot: {
        professional: [
          'That one got away from us a bit. Let\'s regroup and focus on the next shot.',
          'Not quite the result we were looking for, but we\'ll bounce back.',
          'That happens to the best of us. The key is to stay mentally tough.',
        ],
        enthusiastic: [
          'Ooh, that one took an adventure! But hey, that\'s golf for you!',
          'Well, that ball decided to explore the countryside! No worries!',
          'That shot had character! Let\'s see what magic we can work from here!',
        ],
        motivational: [
          'No problem at all! Every great player has shots like that. Stay positive!',
          'That\'s golf! The next shot is a fresh start. You\'ve got this!',
          'Shake it off! Champions are made by how they respond to adversity!',
        ],
        humorous: [
          'I think that ball got confused and asked for directions to the wrong green!',
          'Well, that ball just took the scenic route! At least it\'s getting exercise!',
          'That shot was more adventurous than a treasure hunt!',
        ],
        zen: [
          'Every shot teaches us something. Accept what happened and move forward.',
          'The path of golf includes all shots, both perfect and imperfect.',
          'Release attachment to the outcome. Focus on the present moment.',
        ],
        british: [
          'Oh dear, that one\'s gone for a bit of a wander! Not to worry though!',
          'That ball seems to have taken a slight detour, but we\'ll sort it out!',
          'Bit of a wonky one there, but that\'s the game isn\'t it!',
        ]
      },
      putt: {
        professional: [
          'Nice read on the green. The pace looks good from here.',
          'Smooth putting stroke. You can see the confidence in the setup.',
          'The ball is tracking well along the intended line.',
        ],
        enthusiastic: [
          'Here it comes! Rolling beautifully toward the cup!',
          'Look at that perfect pace! This could be the one!',
          'Rolling, rolling, rolling... this looks promising!',
        ],
        motivational: [
          'Trust your read! You\'ve got the perfect pace on this putt!',
          'Beautiful stroke! Stay confident - you\'ve got this!',
          'Perfect tempo! Let the ball find its way home!',
        ],
        humorous: [
          'That ball is taking its time to think about going in the hole!',
          'Come on little ball, don\'t be shy! The hole is right there!',
          'That putt is having a conversation with the hole about moving in!',
        ],
        zen: [
          'The ball seeks its natural path to the center. Trust the process.',
          'Like a gentle stream flowing toward the ocean, the ball finds its way.',
          'Perfect stillness in motion. The putt becomes one with the green.',
        ],
        british: [
          'Lovely pace on this putt! Rolling true toward the cup!',
          'That\'s a proper stroke there! The ball\'s got a good chance!',
          'Rolling smoothly along the line! This could drop!',
        ]
      }
    };

    const situationTemplates = commentaryTemplates[request.situation] || commentaryTemplates.good_shot;
    const voiceTemplates = situationTemplates[request.voiceId] || situationTemplates.professional;
    
    return voiceTemplates[Math.floor(Math.random() * voiceTemplates.length)];
  }

  private getMockCommentary(request: CommentaryRequest): CommentaryResponse {
    const commentary = this.generateContextualCommentary(request);
    
    return {
      text: commentary,
      voiceUsed: request.voiceId,
      duration: Math.ceil(commentary.length / 10),
    };
  }

  async getCommentaryForSituation(situation: string, shot: any): Promise<CommentaryResponse> {
    // Determine the situation based on shot data
    let commentarySituation: CommentaryRequest['situation'] = 'general';
    
    if (shot.club?.toLowerCase().includes('putter')) {
      commentarySituation = 'putt';
    } else if (shot.club?.toLowerCase().includes('driver')) {
      commentarySituation = 'tee_shot';
    } else if (shot.distance && shot.distance < 150) {
      commentarySituation = 'approach';
    } else if (shot.accuracy && shot.accuracy > 80) {
      commentarySituation = 'good_shot';
    } else if (shot.accuracy && shot.accuracy < 50) {
      commentarySituation = 'bad_shot';
    }

    return this.generateCommentary({
      text: situation,
      voiceId: 'professional', // Default voice
      situation: commentarySituation
    });
  }
}