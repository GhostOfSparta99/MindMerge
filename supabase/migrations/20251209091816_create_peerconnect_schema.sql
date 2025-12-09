/*
  # PeerConnect Database Schema - Phase 1
  
  ## Overview
  This migration creates the foundational database structure for PeerConnect,
  a real-time collaboration platform for Computer Science students.
  
  ## Tables Created
  
  ### 1. profiles
  - Extends Supabase auth.users with additional user metadata
  - Stores display name, avatar, and activity status
  - One-to-one relationship with auth.users
  
  ### 2. rooms
  - Represents virtual collaboration spaces
  - Each room has a unique code for joining
  - Tracks room status (active/archived) and type (video/code/whiteboard)
  - Stores room creator and metadata
  
  ### 3. room_participants
  - Junction table for many-to-many relationship between users and rooms
  - Tracks who is currently in which room
  - Records join time and participant status
  
  ### 4. session_notes
  - Persists code snippets and content from collaboration sessions
  - Links to specific rooms for future revision
  - Stores content type (code/whiteboard/chat) and language
  
  ### 5. messages
  - Real-time chat messages within rooms
  - Includes sender information and timestamps
  - Supports different message types (text/system/file)
  
  ## Security
  - Row Level Security (RLS) enabled on all tables
  - Policies ensure users can only access rooms they've joined
  - Profile data is publicly readable but only self-editable
  
  ## Important Notes
  - Uses UUID for all primary keys (security best practice)
  - Timestamps use timestamptz for timezone awareness
  - All foreign keys have CASCADE deletes for data integrity
  - Indexes added on frequently queried columns for performance
*/

-- Enable UUID extension if not already enabled
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =====================================================
-- STEP 1: Create all tables
-- =====================================================

-- Table: profiles
CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text NOT NULL,
  avatar_url text,
  bio text DEFAULT '',
  status text DEFAULT 'offline' CHECK (status IN ('online', 'offline', 'busy')),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Table: rooms
CREATE TABLE IF NOT EXISTS rooms (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  room_code text UNIQUE NOT NULL,
  name text NOT NULL,
  description text DEFAULT '',
  creator_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  room_type text DEFAULT 'full' CHECK (room_type IN ('video', 'code', 'whiteboard', 'full')),
  status text DEFAULT 'active' CHECK (status IN ('active', 'archived')),
  max_participants integer DEFAULT 10,
  is_public boolean DEFAULT false,
  password_hash text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Table: room_participants
CREATE TABLE IF NOT EXISTS room_participants (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  room_id uuid NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  joined_at timestamptz DEFAULT now(),
  left_at timestamptz,
  is_active boolean DEFAULT true,
  role text DEFAULT 'participant' CHECK (role IN ('host', 'moderator', 'participant')),
  UNIQUE(room_id, user_id)
);

-- Table: session_notes
CREATE TABLE IF NOT EXISTS session_notes (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  room_id uuid NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
  created_by uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL,
  content text NOT NULL DEFAULT '',
  content_type text DEFAULT 'code' CHECK (content_type IN ('code', 'whiteboard', 'markdown', 'plaintext')),
  language text DEFAULT 'javascript',
  tags text[] DEFAULT '{}',
  is_pinned boolean DEFAULT false,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Table: messages
CREATE TABLE IF NOT EXISTS messages (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  room_id uuid NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
  sender_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  content text NOT NULL,
  message_type text DEFAULT 'text' CHECK (message_type IN ('text', 'system', 'code', 'file')),
  metadata jsonb DEFAULT '{}',
  created_at timestamptz DEFAULT now()
);

-- =====================================================
-- STEP 2: Create indexes
-- =====================================================

CREATE INDEX IF NOT EXISTS idx_rooms_room_code ON rooms(room_code);
CREATE INDEX IF NOT EXISTS idx_rooms_creator_id ON rooms(creator_id);
CREATE INDEX IF NOT EXISTS idx_room_participants_room_id ON room_participants(room_id);
CREATE INDEX IF NOT EXISTS idx_room_participants_user_id ON room_participants(user_id);
CREATE INDEX IF NOT EXISTS idx_session_notes_room_id ON session_notes(room_id);
CREATE INDEX IF NOT EXISTS idx_session_notes_created_by ON session_notes(created_by);
CREATE INDEX IF NOT EXISTS idx_messages_room_id ON messages(room_id);
CREATE INDEX IF NOT EXISTS idx_messages_created_at ON messages(created_at DESC);

-- =====================================================
-- STEP 3: Enable RLS on all tables
-- =====================================================

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE room_participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE session_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;

-- =====================================================
-- STEP 4: Create RLS Policies
-- =====================================================

-- Profiles policies
CREATE POLICY "Profiles are publicly readable"
  ON profiles FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can insert own profile"
  ON profiles FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

-- Rooms policies
CREATE POLICY "Users can view rooms they participate in"
  ON rooms FOR SELECT
  TO authenticated
  USING (
    is_public = true OR
    creator_id = auth.uid() OR
    EXISTS (
      SELECT 1 FROM room_participants
      WHERE room_participants.room_id = rooms.id
      AND room_participants.user_id = auth.uid()
    )
  );

CREATE POLICY "Authenticated users can create rooms"
  ON rooms FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = creator_id);

CREATE POLICY "Room creators can update their rooms"
  ON rooms FOR UPDATE
  TO authenticated
  USING (auth.uid() = creator_id)
  WITH CHECK (auth.uid() = creator_id);

CREATE POLICY "Room creators can delete their rooms"
  ON rooms FOR DELETE
  TO authenticated
  USING (auth.uid() = creator_id);

-- Room participants policies
CREATE POLICY "Users can view participants in their rooms"
  ON room_participants FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM room_participants AS rp
      WHERE rp.room_id = room_participants.room_id
      AND rp.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can join rooms"
  ON room_participants FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own participation"
  ON room_participants FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can leave rooms"
  ON room_participants FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Session notes policies
CREATE POLICY "Users can view notes from their rooms"
  ON session_notes FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM room_participants
      WHERE room_participants.room_id = session_notes.room_id
      AND room_participants.user_id = auth.uid()
    )
  );

CREATE POLICY "Room participants can create notes"
  ON session_notes FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = created_by AND
    EXISTS (
      SELECT 1 FROM room_participants
      WHERE room_participants.room_id = session_notes.room_id
      AND room_participants.user_id = auth.uid()
    )
  );

CREATE POLICY "Note creators can update their notes"
  ON session_notes FOR UPDATE
  TO authenticated
  USING (auth.uid() = created_by)
  WITH CHECK (auth.uid() = created_by);

CREATE POLICY "Note creators can delete their notes"
  ON session_notes FOR DELETE
  TO authenticated
  USING (auth.uid() = created_by);

-- Messages policies
CREATE POLICY "Users can view messages from their rooms"
  ON messages FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM room_participants
      WHERE room_participants.room_id = messages.room_id
      AND room_participants.user_id = auth.uid()
    )
  );

CREATE POLICY "Room participants can send messages"
  ON messages FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = sender_id AND
    EXISTS (
      SELECT 1 FROM room_participants
      WHERE room_participants.room_id = messages.room_id
      AND room_participants.user_id = auth.uid()
      AND room_participants.is_active = true
    )
  );

CREATE POLICY "Message senders can delete their messages"
  ON messages FOR DELETE
  TO authenticated
  USING (auth.uid() = sender_id);

-- =====================================================
-- STEP 5: Utility Functions and Triggers
-- =====================================================

-- Function to generate unique room codes
CREATE OR REPLACE FUNCTION generate_room_code()
RETURNS text
LANGUAGE plpgsql
AS $$
DECLARE
  chars text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  result text := '';
  i integer;
BEGIN
  FOR i IN 1..6 LOOP
    result := result || substr(chars, floor(random() * length(chars) + 1)::integer, 1);
  END LOOP;
  RETURN result;
END;
$$;

-- Trigger to auto-generate room code if not provided
CREATE OR REPLACE FUNCTION set_room_code()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.room_code IS NULL OR NEW.room_code = '' THEN
    NEW.room_code := generate_room_code();
    
    -- Ensure uniqueness
    WHILE EXISTS (SELECT 1 FROM rooms WHERE room_code = NEW.room_code) LOOP
      NEW.room_code := generate_room_code();
    END LOOP;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trigger_set_room_code
  BEFORE INSERT ON rooms
  FOR EACH ROW
  EXECUTE FUNCTION set_room_code();

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER trigger_update_profiles_updated_at
  BEFORE UPDATE ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER trigger_update_rooms_updated_at
  BEFORE UPDATE ON rooms
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER trigger_update_session_notes_updated_at
  BEFORE UPDATE ON session_notes
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at();