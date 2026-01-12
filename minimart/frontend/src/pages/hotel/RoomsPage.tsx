import { useState, useEffect } from 'react';
import { Plus, RefreshCw, Bed, Edit2 } from 'lucide-react';
import { hotel } from '../../lib/api';
import { Room, CreateRoomDTO, RoomStatus } from '../../types/hotel';
import showToast from '../../lib/toast';
import { Loader } from '../../components/ui/Loader';
import { useRole } from '../../hooks/useRole';

export function RoomsPage() {
  const { isAdmin } = useRole();
  const [rooms, setRooms] = useState<Room[]>([]);
  const [loading, setLoading] = useState(true);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingRoom, setEditingRoom] = useState<Room | null>(null);
  const [formData, setFormData] = useState<CreateRoomDTO>({
    roomNumber: '',
    type: 'single',
    pricePerNight: 0,
    status: 'available',
  });

  const fetchRooms = async () => {
    try {
      setLoading(true);
      const data = await hotel.rooms.listWithOccupants();
      setRooms(data);
    } catch (error) {
      console.error('Failed to fetch rooms:', error);
      showToast.error('Failed to load rooms');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRooms();
  }, []);

  const handleOpenCreate = () => {
    setEditingRoom(null);
    setFormData({
      roomNumber: '',
      type: 'single',
      pricePerNight: 0,
      status: 'available',
    });
    setIsFormOpen(true);
  };

  const handleOpenEdit = (room: Room) => {
    setEditingRoom(room);
    setFormData({
      roomNumber: room.roomNumber,
      type: room.type,
      pricePerNight: room.pricePerNight,
      status: room.status,
    });
    setIsFormOpen(true);
  };

  const handleCloseForm = () => {
    setIsFormOpen(false);
    setEditingRoom(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.roomNumber.trim()) {
      showToast.error('Room number is required');
      return;
    }

    if (formData.pricePerNight <= 0) {
      showToast.error('Price per night must be greater than 0');
      return;
    }

    try {
      if (editingRoom) {
        await hotel.rooms.update(editingRoom._id, formData);
        showToast.success('Room updated successfully');
      } else {
        await hotel.rooms.create(formData);
        showToast.success('Room created successfully');
      }
      handleCloseForm();
      fetchRooms();
    } catch (error: any) {
      const message = error.response?.data?.message || error.message || 'Failed to save room';
      showToast.error(message);
    }
  };

  const handleStatusChange = async (roomId: string, status: RoomStatus) => {
    try {
      await hotel.rooms.updateStatus(roomId, status);
      showToast.success('Room status updated');
      fetchRooms();
    } catch (error: any) {
      const message = error.response?.data?.message || error.message || 'Failed to update status';
      showToast.error(message);
    }
  };

  const getStatusColor = (status: RoomStatus) => {
    switch (status) {
      case 'available':
        return 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30';
      case 'occupied':
        return 'bg-red-500/20 text-red-400 border-red-500/30';
      case 'cleaning':
        return 'bg-amber-500/20 text-amber-400 border-amber-500/30';
      case 'maintenance':
        return 'bg-slate-500/20 text-slate-400 border-slate-500/30';
      default:
        return 'bg-slate-500/20 text-slate-400 border-slate-500/30';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-white">Rooms</h1>
          <p className="text-sm text-slate-400 mt-1">Manage hotel rooms</p>
        </div>
        <div className="flex items-center gap-2 sm:gap-3">
          <button
            onClick={fetchRooms}
            disabled={loading}
            className="p-2 sm:p-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors disabled:opacity-50 min-h-[44px] min-w-[44px] flex items-center justify-center"
            title="Refresh"
          >
            <RefreshCw className={`w-5 h-5 ${loading ? 'animate-spin' : ''}`} />
          </button>
          {isAdmin && (
            <button
              onClick={handleOpenCreate}
              className="flex items-center gap-2 px-4 py-2.5 sm:px-5 sm:py-3 bg-emerald-500 hover:bg-emerald-600 text-white font-medium rounded-xl transition-colors min-h-[44px]"
            >
              <Plus className="w-5 h-5" />
              Add Room
            </button>
          )}
        </div>
      </div>

      {/* Rooms Grid */}
      {loading ? (
        <div className="flex items-center justify-center h-64">
          <Loader text="Loading rooms..." />
        </div>
      ) : rooms.length === 0 ? (
        <div className="bg-slate-900 rounded-2xl border border-slate-800 p-12">
          <div className="flex flex-col items-center justify-center text-slate-400">
            <Bed className="w-12 h-12 mb-4 opacity-50" />
            <p className="text-lg font-medium mb-1">No rooms found</p>
            <p className="text-sm">Create your first room to get started</p>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {rooms.map((room) => (
            <div
              key={room._id}
              className="bg-slate-900 rounded-2xl border border-slate-800 p-5 hover:border-slate-700 transition-all"
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl bg-slate-800 flex items-center justify-center">
                    <Bed className="w-6 h-6 text-emerald-400" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-white">{room.roomNumber}</h3>
                    <p className="text-sm text-slate-400 capitalize">{room.type}</p>
                  </div>
                </div>
                {isAdmin && (
                  <button
                    onClick={() => handleOpenEdit(room)}
                    className="p-2 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-emerald-400 transition-colors min-h-[44px] min-w-[44px] flex items-center justify-center"
                    title="Edit"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                )}
              </div>
              <div className="space-y-3">
                <div>
                  <p className="text-xs text-slate-500 mb-1">Price per Night</p>
                  <p className="text-xl font-bold text-emerald-400">
                    ₹{room.pricePerNight.toLocaleString()}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 mb-2">Status</p>
                  {isAdmin ? (
                    <select
                      value={room.status}
                      onChange={(e) => handleStatusChange(room._id, e.target.value as RoomStatus)}
                      className={`w-full px-3 py-2 rounded-lg text-sm font-medium border transition-colors min-h-[44px] ${getStatusColor(room.status)}`}
                    >
                      <option value="available">Available</option>
                      <option value="occupied">Occupied</option>
                      <option value="cleaning">Cleaning</option>
                      <option value="maintenance">Maintenance</option>
                    </select>
                  ) : (
                    <div className={`w-full px-3 py-2 rounded-lg text-sm font-medium border min-h-[44px] flex items-center ${getStatusColor(room.status)}`}>
                      {room.status.charAt(0).toUpperCase() + room.status.slice(1)}
                    </div>
                  )}
                </div>
                {room.status === 'occupied' && room.occupant && (
                  <div className="mt-2 p-2 bg-red-500/10 border border-red-500/30 rounded-lg">
                    <p className="text-xs text-red-400 font-medium">Occupied by: {room.occupant.fullName}</p>
                  </div>
                )}
                {room.status === 'cleaning' && (
                  <div className="mt-2 p-2 bg-amber-500/10 border border-amber-500/30 rounded-lg">
                    <p className="text-xs text-amber-400 font-medium">⚠️ Cleaning Required</p>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add/Edit Modal */}
      {isFormOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4" style={{marginTop: '0'}}>
          <div className="bg-slate-900 rounded-2xl w-full max-w-md sm:max-w-lg border border-slate-700 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-slate-800">
              <h2 className="text-xl font-bold text-white">{editingRoom ? 'Edit Room' : 'Add Room'}</h2>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">Room Number *</label>
                <input
                  type="text"
                  value={formData.roomNumber}
                  onChange={(e) => setFormData({ ...formData, roomNumber: e.target.value.toUpperCase() })}
                  placeholder="e.g., 101"
                  className="w-full px-4 py-2.5 sm:py-3 bg-slate-800 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 transition-all min-h-[44px]"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">Room Type *</label>
                <select
                  value={formData.type}
                  onChange={(e) => setFormData({ ...formData, type: e.target.value as any })}
                  className="w-full px-4 py-2.5 sm:py-3 bg-slate-800 border border-slate-700 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/50 transition-all min-h-[44px]"
                  required
                >
                  <option value="single">Single</option>
                  <option value="double">Double</option>
                  <option value="deluxe">Deluxe</option>
                  <option value="family">Family</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">Price per Night (₹) *</label>
                <input
                  type="number"
                  value={formData.pricePerNight}
                  onChange={(e) => setFormData({ ...formData, pricePerNight: parseFloat(e.target.value) || 0 })}
                  placeholder="0"
                  min="0"
                  step="0.01"
                  className="w-full px-4 py-2.5 sm:py-3 bg-slate-800 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 transition-all min-h-[44px]"
                  required
                />
              </div>
              {!editingRoom && (
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">Status</label>
                  <select
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value as RoomStatus })}
                    className="w-full px-4 py-2.5 sm:py-3 bg-slate-800 border border-slate-700 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/50 transition-all min-h-[44px]"
                  >
                    <option value="available">Available</option>
                    <option value="occupied">Occupied</option>
                    <option value="cleaning">Cleaning</option>
                    <option value="maintenance">Maintenance</option>
                  </select>
                </div>
              )}
              <div className="flex flex-col sm:flex-row gap-3 pt-4">
                <button
                  type="button"
                  onClick={handleCloseForm}
                  className="flex-1 px-4 py-2.5 sm:py-3 bg-slate-800 hover:bg-slate-700 text-white font-medium rounded-xl transition-colors min-h-[44px]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-2.5 sm:py-3 bg-emerald-500 hover:bg-emerald-600 text-white font-medium rounded-xl transition-colors min-h-[44px]"
                >
                  {editingRoom ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default RoomsPage;

