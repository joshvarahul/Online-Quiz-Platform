import type { QuizRoom } from '../types';
import { MOCK_QUESTIONS } from './mockData';
import { supabase, isSupabaseConfigured, localDb } from '../lib/supabase';

export type MultiplayerEventCallback = (
  room: QuizRoom,
  event?: { type: 'chat' | 'emoji'; payload: any }
) => void;

/**
 * Validates if a string is a valid UUID
 */
const isUuid = (id: string): boolean => {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
};

class RealtimeService {
  private rooms: Map<string, QuizRoom> = new Map();
  private listeners: Map<string, MultiplayerEventCallback[]> = new Map();
  private activeSimulations: Map<string, number> = new Map(); // roomId -> timerIntervalId
  private channels: Map<string, any> = new Map(); // roomCode -> RealtimeChannel

  /**
   * Generates a 6-digit room code
   */
  generateRoomCode(): string {
    return Math.floor(100000 + Math.random() * 900000).toString();
  }

  /**
   * Create a new multiplayer lobby
   */
  async createRoom(hostId: string, hostName: string, title: string, numQuestions: number = 5): Promise<QuizRoom> {
    const roomCode = this.generateRoomCode();
    const questions = MOCK_QUESTIONS.slice(0, numQuestions);

    const room: QuizRoom = {
      id: `room-${Date.now()}`,
      roomCode,
      hostId,
      status: 'lobby',
      quizData: {
        title,
        questions,
      },
      players: [
        {
          id: hostId,
          username: hostName,
          score: 0,
          streak: 0,
          isActive: true,
        },
      ],
    };

    if (isSupabaseConfigured && isUuid(hostId)) {
      // Auto-heal check: ensure host profile exists in DB to prevent foreign key errors
      const { data: profileCheck } = await supabase
        .from('user_profiles')
        .select('id')
        .eq('id', hostId)
        .maybeSingle();

      if (!profileCheck) {
        const { error: profileError } = await supabase
          .from('user_profiles')
          .insert({
            id: hostId,
            username: hostName,
            xp: 100,
            coins: 50,
            level: 1,
            streak: 1
          });

        if (profileError) {
          throw new Error(`Failed to initialize host profile: ${profileError.message}`);
        }
      }

      const { data, error } = await supabase
        .from('quiz_rooms')
        .insert({
          room_code: roomCode,
          host_id: hostId,
          status: 'lobby',
          quiz_data: { title, questions }
        })
        .select()
        .single();

      if (error) {
        throw new Error(`Failed to create room in database: ${error.message}`);
      }
      room.id = data.id;
    }

    this.rooms.set(roomCode, room);
    return room;
  }

  /**
   * Join an existing lobby using code
   */
  async joinRoom(roomCode: string, userId: string, username: string): Promise<QuizRoom | null> {
    let room: QuizRoom | null = null;

    if (isSupabaseConfigured) {
      const { data, error } = await supabase
        .from('quiz_rooms')
        .select('*')
        .eq('room_code', roomCode)
        .single();

      if (error || !data) return null;
      if (data.status !== 'lobby') return null;

      room = {
        id: data.id,
        roomCode: data.room_code,
        hostId: data.host_id,
        status: data.status,
        quizData: data.quiz_data,
        players: [], // roster will sync via Presence tracking
      };

      this.rooms.set(roomCode, room);
    } else {
      room = this.rooms.get(roomCode) || null;
      if (!room || room.status !== 'lobby') return null;

      // Check if player already in room
      const exists = room.players.find((p) => p.id === userId);
      if (!exists) {
        room.players.push({
          id: userId,
          username,
          score: 0,
          streak: 0,
          isActive: true,
        });
      }
    }

    return room;
  }

  /**
   * Subscribe to room events (host/joiner syncs)
   */
  subscribe(roomCode: string, callback: MultiplayerEventCallback): void {
    if (!this.listeners.has(roomCode)) {
      this.listeners.set(roomCode, []);
    }
    this.listeners.get(roomCode)!.push(callback);

    const user = localDb.getUser();

    if (isSupabaseConfigured && user && !this.channels.has(roomCode)) {
      const channel = supabase.channel(`room_${roomCode}`, {
        config: {
          presence: {
            key: user.id,
          },
        },
      });

      channel
        .on('presence', { event: 'sync' }, () => {
          const presenceState = channel.presenceState();
          const players: any[] = [];

          Object.keys(presenceState).forEach((key) => {
            const userPresences = presenceState[key] as any[];
            if (userPresences && userPresences.length > 0) {
              const presence = userPresences[0];
              players.push({
                id: presence.id || key,
                username: presence.username || 'Player',
                score: presence.score || 0,
                streak: presence.streak || 0,
                isActive: presence.isActive !== false,
                powerUp: presence.powerUp,
              });
            }
          });

          const currentRoom = this.rooms.get(roomCode);
          if (currentRoom) {
            // Anti-flicker: Ensure host remains in players array during sync lag
            const hostExists = players.find(p => p.id === currentRoom.hostId);
            if (!hostExists) {
              const hostPlayer = currentRoom.players.find(p => p.id === currentRoom.hostId);
              if (hostPlayer) {
                players.unshift(hostPlayer);
              }
            }

            // Anti-flicker: Ensure current user remains in players array during sync lag
            const userExists = players.find(p => p.id === user.id);
            if (!userExists) {
              const userPlayer = currentRoom.players.find(p => p.id === user.id);
              if (userPlayer) {
                players.push(userPlayer);
              }
            }

            currentRoom.players = players;
            this.notify(roomCode);
          }
        })
        .on('broadcast', { event: 'start_game' }, () => {
          const currentRoom = this.rooms.get(roomCode);
          if (currentRoom) {
            currentRoom.status = 'active';
            this.notify(roomCode);
          }
        })
        .on('broadcast', { event: 'state_update' }, ({ payload }: { payload: any }) => {
          const currentRoom = this.rooms.get(roomCode);
          if (currentRoom && payload?.player) {
            const idx = currentRoom.players.findIndex((p) => p.id === payload.player.id);
            if (idx > -1) {
              currentRoom.players[idx] = payload.player;
            } else {
              currentRoom.players.push(payload.player);
            }
            this.notify(roomCode);
          }
        })
        .on('broadcast', { event: 'chat' }, ({ payload }: { payload: any }) => {
          this.notify(roomCode, { type: 'chat', payload });
        })
        .on('broadcast', { event: 'emoji' }, ({ payload }: { payload: any }) => {
          this.notify(roomCode, { type: 'emoji', payload });
        })
        .subscribe(async (status: string) => {
          if (status === 'SUBSCRIBED') {
            await channel.track({
              id: user.id,
              username: user.username,
              score: 0,
              streak: 0,
              isActive: true,
            });
          }
        });

      this.channels.set(roomCode, channel);
    }

    const room = this.rooms.get(roomCode);
    if (room) callback(room);
  }

  /**
   * Unsubscribe from events
   */
  unsubscribe(roomCode: string, callback: MultiplayerEventCallback): void {
    const list = this.listeners.get(roomCode);
    if (list) {
      const filtered = list.filter((l) => l !== callback);
      this.listeners.set(roomCode, filtered);

      if (filtered.length === 0) {
        const channel = this.channels.get(roomCode);
        if (channel) {
          channel.unsubscribe();
          supabase.removeChannel(channel);
          this.channels.delete(roomCode);
        }
      }
    }
  }

  /**
   * Start the quiz match
   */
  async startQuiz(roomCode: string): Promise<void> {
    const room = this.rooms.get(roomCode);
    if (!room) return;

    room.status = 'active';
    this.notify(roomCode);

    if (isSupabaseConfigured && isUuid(room.hostId)) {
      await supabase
        .from('quiz_rooms')
        .update({ status: 'active' })
        .eq('room_code', roomCode);

      const channel = this.channels.get(roomCode);
      if (channel) {
        await channel.send({
          type: 'broadcast',
          event: 'start_game',
          payload: {},
        });
      }
    } else {
      this.startBotSimulation(roomCode);
    }
  }

  /**
   * Submit score update for a player
   */
  submitPlayerAnswer(roomCode: string, userId: string, isCorrect: boolean, solvingTimeSec: number): void {
    const room = this.rooms.get(roomCode);
    if (!room) return;

    let player = room.players.find((p) => p.id === userId);
    if (!player) {
      // Auto-heal race condition: construct player record on-the-fly if presence sync is lagging
      const user = localDb.getUser();
      player = {
        id: userId,
        username: userId === user.id ? user.username : 'Challenger',
        score: 0,
        streak: 0,
        isActive: true,
      };
      room.players.push(player);
    }

    if (player) {
      if (isCorrect) {
        player.streak += 1;
        // Base points: 100, speed bonus up to 50 points, streak multiplier
        const speedBonus = Math.max(0, Math.floor((30 - solvingTimeSec) * 1.5));
        const multiplier = player.streak >= 3 ? 1.5 : 1.0;
        const pts = Math.floor((100 + speedBonus) * multiplier);

        // Apply Double XP powerup check
        if (player.powerUp === 'Double XP') {
          player.score += pts * 2;
          player.powerUp = undefined;
        } else {
          player.score += pts;
        }
      } else {
        // Shield powerup blocks loss
        if (player.powerUp === 'Shield') {
          player.powerUp = undefined;
        } else {
          player.score = Math.max(0, player.score - 20);
        }
        player.streak = 0;
      }

      if (isSupabaseConfigured) {
        const channel = this.channels.get(roomCode);
        if (channel) {
          channel.track({
            id: userId,
            username: player.username,
            score: player.score,
            streak: player.streak,
            isActive: true,
            powerUp: player.powerUp,
          });

          channel.send({
            type: 'broadcast',
            event: 'state_update',
            payload: { player },
          });
        }
      }
    }

    this.notify(roomCode);
  }

  /**
   * Activate a power-up in multiplayer
   */
  activatePowerUp(roomCode: string, userId: string, powerUp: 'Shield' | 'Freeze' | 'Double XP'): void {
    const room = this.rooms.get(roomCode);
    if (!room) return;

    let player = room.players.find((p) => p.id === userId);
    if (!player) {
      // Auto-heal race condition: construct player record on-the-fly if presence sync is lagging
      const user = localDb.getUser();
      player = {
        id: userId,
        username: userId === user.id ? user.username : 'Challenger',
        score: 0,
        streak: 0,
        isActive: true,
      };
      room.players.push(player);
    }

    if (player) {
      player.powerUp = powerUp;
    }

    // If Freeze, temporarily drop bot response speeds or lock them
    if (powerUp === 'Freeze') {
      room.players.forEach((p) => {
        if (p.id !== userId) {
          p.powerUp = 'Frozen';
        }
      });
    }

    if (isSupabaseConfigured) {
      const channel = this.channels.get(roomCode);
      if (channel && player) {
        channel.track({
          id: userId,
          username: player.username,
          score: player.score,
          streak: player.streak,
          isActive: true,
          powerUp: player.powerUp,
        });

        channel.send({
          type: 'broadcast',
          event: 'state_update',
          payload: { player },
        });
      }
    }

    this.notify(roomCode);
  }

  /**
   * Send a chat message via broadcast channel
   */
  sendChat(roomCode: string, username: string, text: string): void {
    const user = localDb.getUser();
    if (isSupabaseConfigured && user) {
      const channel = this.channels.get(roomCode);
      if (channel) {
        channel.send({
          type: 'broadcast',
          event: 'chat',
          payload: { username, text }
        });
      }
    }
  }

  /**
   * Send an emoji reaction via broadcast channel
   */
  sendEmoji(roomCode: string, username: string, emoji: string): void {
    const user = localDb.getUser();
    if (isSupabaseConfigured && user) {
      const channel = this.channels.get(roomCode);
      if (channel) {
        channel.send({
          type: 'broadcast',
          event: 'emoji',
          payload: { username, emoji }
        });
      }
    }
  }

  /**
   * Cleans up room simulations and database active state
   */
  async leaveRoom(roomCode: string): Promise<void> {
    const intervalId = this.activeSimulations.get(roomCode);
    if (intervalId) {
      clearInterval(intervalId);
      this.activeSimulations.delete(roomCode);
    }

    const user = localDb.getUser();
    
    if (isSupabaseConfigured && user) {
      const room = this.rooms.get(roomCode);
      
      if (room && room.hostId === user.id && isUuid(user.id)) {
        await supabase
          .from('quiz_rooms')
          .update({ status: 'completed' })
          .eq('room_code', roomCode);
      }

      const channel = this.channels.get(roomCode);
      if (channel) {
        channel.unsubscribe();
        supabase.removeChannel(channel);
        this.channels.delete(roomCode);
      }
    }

    this.rooms.delete(roomCode);
  }

  /**
   * Private bot trigger routines
   */
  private startBotSimulation(roomCode: string): void {
    // Add bots if there's only 1 real player
    const room = this.rooms.get(roomCode);
    if (!room) return;

    const botNames = ['QuizWhiz', 'ByteMaster', 'UPSC_Aspirant', 'AlphaSolve'];
    const botIds = ['bot-1', 'bot-2', 'bot-3'];

    // Spawn 2 bots
    if (room.players.length === 1) {
      for (let i = 0; i < 2; i++) {
        room.players.push({
          id: botIds[i]!,
          username: botNames[Math.floor(Math.random() * botNames.length) + i] || 'Challenger',
          score: 0,
          streak: 0,
          isActive: true,
        });
      }
    }

    let questionIndex = 0;
    const totalQ = room.quizData.questions.length;

    const intervalId = setInterval(() => {
      const currentRoom = this.rooms.get(roomCode);
      if (!currentRoom || currentRoom.status !== 'active') {
        clearInterval(intervalId);
        return;
      }

      // Check if finished
      if (questionIndex >= totalQ) {
        currentRoom.status = 'completed';
        this.notify(roomCode);
        clearInterval(intervalId);
        return;
      }

      // Bots answer current question
      currentRoom.players.forEach((p) => {
        if (p.id.startsWith('bot-')) {
          // If frozen, bot skips scoring for this step
          if (p.powerUp === 'Frozen') {
            p.powerUp = undefined;
            return;
          }

          const isCorrect = Math.random() > 0.35; // 65% accuracy
          const speed = Math.floor(Math.random() * 15) + 3;

          if (isCorrect) {
            p.streak += 1;
            const multiplier = p.streak >= 3 ? 1.5 : 1.0;
            const pts = Math.floor((100 + Math.max(0, 30 - speed)) * multiplier);
            p.score += pts;
          } else {
            p.score = Math.max(0, p.score - 10);
            p.streak = 0;
          }

          // Randomly trigger bot powerups
          if (Math.random() > 0.75 && !p.powerUp) {
            const powerups = ['Shield', 'Double XP'] as const;
            p.powerUp = powerups[Math.floor(Math.random() * powerups.length)];
          }
        }
      });

      questionIndex++;
      this.notify(roomCode);
    }, 6000); // bot answers every 6 seconds

    this.activeSimulations.set(roomCode, intervalId as any);
  }

  private notify(roomCode: string, event?: { type: 'chat' | 'emoji'; payload: any }): void {
    const room = this.rooms.get(roomCode);
    const list = this.listeners.get(roomCode);
    if (room && list) {
      list.forEach((cb) => cb({ ...room }, event));
    }
  }
}

export const realtimeService = new RealtimeService();
