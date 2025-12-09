export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          display_name: string
          avatar_url: string | null
          bio: string
          status: 'online' | 'offline' | 'busy'
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          display_name: string
          avatar_url?: string | null
          bio?: string
          status?: 'online' | 'offline' | 'busy'
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          display_name?: string
          avatar_url?: string | null
          bio?: string
          status?: 'online' | 'offline' | 'busy'
          created_at?: string
          updated_at?: string
        }
      }
      rooms: {
        Row: {
          id: string
          room_code: string
          name: string
          description: string
          creator_id: string
          room_type: 'video' | 'code' | 'whiteboard' | 'full'
          status: 'active' | 'archived'
          max_participants: number
          is_public: boolean
          password_hash: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          room_code: string
          name: string
          description?: string
          creator_id: string
          room_type?: 'video' | 'code' | 'whiteboard' | 'full'
          status?: 'active' | 'archived'
          max_participants?: number
          is_public?: boolean
          password_hash?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          room_code?: string
          name?: string
          description?: string
          creator_id?: string
          room_type?: 'video' | 'code' | 'whiteboard' | 'full'
          status?: 'active' | 'archived'
          max_participants?: number
          is_public?: boolean
          password_hash?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      room_participants: {
        Row: {
          id: string
          room_id: string
          user_id: string
          joined_at: string
          left_at: string | null
          is_active: boolean
          role: 'host' | 'moderator' | 'participant'
        }
        Insert: {
          id?: string
          room_id: string
          user_id: string
          joined_at?: string
          left_at?: string | null
          is_active?: boolean
          role?: 'host' | 'moderator' | 'participant'
        }
        Update: {
          id?: string
          room_id?: string
          user_id?: string
          joined_at?: string
          left_at?: string | null
          is_active?: boolean
          role?: 'host' | 'moderator' | 'participant'
        }
      }
      session_notes: {
        Row: {
          id: string
          room_id: string
          created_by: string
          title: string
          content: string
          content_type: 'code' | 'whiteboard' | 'markdown' | 'plaintext'
          language: string
          tags: string[]
          is_pinned: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          room_id: string
          created_by: string
          title: string
          content?: string
          content_type?: 'code' | 'whiteboard' | 'markdown' | 'plaintext'
          language?: string
          tags?: string[]
          is_pinned?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          room_id?: string
          created_by?: string
          title?: string
          content?: string
          content_type?: 'code' | 'whiteboard' | 'markdown' | 'plaintext'
          language?: string
          tags?: string[]
          is_pinned?: boolean
          created_at?: string
          updated_at?: string
        }
      }
      messages: {
        Row: {
          id: string
          room_id: string
          sender_id: string
          content: string
          message_type: 'text' | 'system' | 'code' | 'file'
          metadata: Json
          created_at: string
        }
        Insert: {
          id?: string
          room_id: string
          sender_id: string
          content: string
          message_type?: 'text' | 'system' | 'code' | 'file'
          metadata?: Json
          created_at?: string
        }
        Update: {
          id?: string
          room_id?: string
          sender_id?: string
          content?: string
          message_type?: 'text' | 'system' | 'code' | 'file'
          metadata?: Json
          created_at?: string
        }
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      [_ in never]: never
    }
  }
}
