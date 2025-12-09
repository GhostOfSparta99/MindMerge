import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { Plus, LogOut, Video, Code, Layout, Users } from 'lucide-react';
import type { Database } from '../lib/database.types';

type Room = Database['public']['Tables']['rooms']['Row'];

export function Dashboard() {
  const { user, signOut } = useAuth();
  const [rooms, setRooms] = useState<Room[]>([]);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showJoinModal, setShowJoinModal] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadRooms();
  }, [user]);

  const loadRooms = async () => {
    const { data } = await supabase
      .from('rooms')
      .select('*')
      .eq('creator_id', user?.id)
      .eq('status', 'active')
      .order('created_at', { ascending: false });

    if (data) setRooms(data);
  };

  const handleCreateRoom = async (name: string, roomType: Room['room_type']) => {
    setLoading(true);
    try {
      const { data: room, error } = await supabase
        .from('rooms')
        .insert({
          name,
          room_code: '',
          creator_id: user!.id,
          room_type: roomType,
          is_public: false,
        })
        .select()
        .single();

      if (error) throw error;

      if (room) {
        await supabase.from('room_participants').insert({
          room_id: room.id,
          user_id: user!.id,
          role: 'host',
        });

        await loadRooms();
        setShowCreateModal(false);
      }
    } catch (error) {
      console.error('Error creating room:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleJoinRoom = async (roomCode: string) => {
    setLoading(true);
    try {
      const { data: room } = await supabase
        .from('rooms')
        .select('*')
        .eq('room_code', roomCode.toUpperCase())
        .maybeSingle();

      if (!room) {
        alert('Room not found');
        return;
      }

      await supabase.from('room_participants').insert({
        room_id: room.id,
        user_id: user!.id,
        role: 'participant',
      });

      await loadRooms();
      setShowJoinModal(false);
    } catch (error) {
      console.error('Error joining room:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center">
              <span className="text-lg font-bold text-white">PC</span>
            </div>
            <h1 className="text-2xl font-bold text-gray-900">PeerConnect</h1>
          </div>
          <button
            onClick={() => signOut()}
            className="flex items-center gap-2 px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h2 className="text-3xl font-bold text-gray-900">Your Rooms</h2>
            <p className="text-gray-600 mt-1">Create or join collaboration spaces</p>
          </div>
          <div className="flex gap-3">
            <button
              onClick={() => setShowJoinModal(true)}
              className="px-6 py-3 bg-white border-2 border-blue-600 text-blue-600 rounded-lg font-medium hover:bg-blue-50 transition-colors"
            >
              Join Room
            </button>
            <button
              onClick={() => setShowCreateModal(true)}
              className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition-colors shadow-lg hover:shadow-xl"
            >
              <Plus className="w-5 h-5" />
              Create Room
            </button>
          </div>
        </div>

        {rooms.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-2xl border-2 border-dashed border-gray-300">
            <Users className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-gray-900 mb-2">No rooms yet</h3>
            <p className="text-gray-600 mb-6">Create your first room to start collaborating</p>
            <button
              onClick={() => setShowCreateModal(true)}
              className="inline-flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition-colors"
            >
              <Plus className="w-5 h-5" />
              Create Your First Room
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {rooms.map((room) => (
              <RoomCard key={room.id} room={room} />
            ))}
          </div>
        )}
      </main>

      {showCreateModal && (
        <CreateRoomModal
          onClose={() => setShowCreateModal(false)}
          onCreate={handleCreateRoom}
          loading={loading}
        />
      )}

      {showJoinModal && (
        <JoinRoomModal
          onClose={() => setShowJoinModal(false)}
          onJoin={handleJoinRoom}
          loading={loading}
        />
      )}
    </div>
  );
}

function RoomCard({ room }: { room: Room }) {
  const icons = {
    video: Video,
    code: Code,
    whiteboard: Layout,
    full: Users,
  };

  const Icon = icons[room.room_type];

  return (
    <div className="bg-white rounded-xl shadow-md hover:shadow-xl transition-all p-6 border border-gray-200 hover:border-blue-300 cursor-pointer">
      <div className="flex items-start justify-between mb-4">
        <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
          <Icon className="w-6 h-6 text-blue-600" />
        </div>
        <span className="px-3 py-1 bg-gray-100 text-gray-700 text-sm font-mono rounded-md">
          {room.room_code}
        </span>
      </div>
      <h3 className="text-xl font-semibold text-gray-900 mb-2">{room.name}</h3>
      {room.description && (
        <p className="text-gray-600 text-sm mb-4 line-clamp-2">{room.description}</p>
      )}
      <div className="flex items-center justify-between text-sm text-gray-500">
        <span className="capitalize">{room.room_type} room</span>
        <span>Max {room.max_participants} users</span>
      </div>
    </div>
  );
}

function CreateRoomModal({
  onClose,
  onCreate,
  loading,
}: {
  onClose: () => void;
  onCreate: (name: string, type: Room['room_type']) => void;
  loading: boolean;
}) {
  const [name, setName] = useState('');
  const [roomType, setRoomType] = useState<Room['room_type']>('full');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim()) {
      onCreate(name, roomType);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-2xl max-w-md w-full p-6">
        <h2 className="text-2xl font-bold text-gray-900 mb-4">Create New Room</h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Room Name
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="My Study Room"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Room Type
            </label>
            <div className="grid grid-cols-2 gap-3">
              {[
                { value: 'full', label: 'Full Suite', icon: Users },
                { value: 'video', label: 'Video Only', icon: Video },
                { value: 'code', label: 'Code Editor', icon: Code },
                { value: 'whiteboard', label: 'Whiteboard', icon: Layout },
              ].map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setRoomType(option.value as Room['room_type'])}
                  className={`p-3 rounded-lg border-2 transition-all ${
                    roomType === option.value
                      ? 'border-blue-600 bg-blue-50'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <option.icon className="w-6 h-6 mx-auto mb-1" />
                  <div className="text-sm font-medium">{option.label}</div>
                </button>
              ))}
            </div>
          </div>

          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
            >
              {loading ? 'Creating...' : 'Create Room'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function JoinRoomModal({
  onClose,
  onJoin,
  loading,
}: {
  onClose: () => void;
  onJoin: (code: string) => void;
  loading: boolean;
}) {
  const [code, setCode] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (code.trim()) {
      onJoin(code);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-2xl max-w-md w-full p-6">
        <h2 className="text-2xl font-bold text-gray-900 mb-4">Join Room</h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Room Code
            </label>
            <input
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent font-mono text-lg tracking-wider text-center"
              placeholder="ABC123"
              maxLength={6}
              required
            />
          </div>

          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
            >
              {loading ? 'Joining...' : 'Join Room'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
