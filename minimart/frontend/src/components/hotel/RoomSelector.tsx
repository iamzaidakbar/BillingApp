import { useState, useRef, useEffect, useMemo } from 'react';
import { Building2, Search, Check, BedSingle, BedDouble, Sparkles, Users, ChevronDown, X } from 'lucide-react';
import { Room } from '../../types/hotel';

interface RoomSelectorProps {
  rooms: Room[];
  /**
   * Selected room IDs.
   * - Single-select mode: string
   * - Multi-select mode: string[]
   */
  value: string | string[];
  /**
   * Change handler.
   * - Single-select mode: emits string
   * - Multi-select mode: emits string[]
   */
  onChange: (value: string | string[]) => void;
  /**
   * When true, enables multi-select mode.
   * When false/omitted, behaves like legacy single-select.
   */
  multiple?: boolean;
  placeholder?: string;
  required?: boolean;
  label?: string;
}

const getRoomTypeIcon = (type: string) => {
  switch (type) {
    case 'single':
      return <BedSingle className="w-4 h-4" />;
    case 'double':
      return <BedDouble className="w-4 h-4" />;
    case 'deluxe':
      return <Sparkles className="w-4 h-4" />;
    case 'family':
      return <Users className="w-4 h-4" />;
    default:
      return <Building2 className="w-4 h-4" />;
  }
};

const getRoomTypeColor = (type: string) => {
  switch (type) {
    case 'single':
      return 'bg-blue-500/20 text-blue-400 border-blue-500/30';
    case 'double':
      return 'bg-purple-500/20 text-purple-400 border-purple-500/30';
    case 'deluxe':
      return 'bg-amber-500/20 text-amber-400 border-amber-500/30';
    case 'family':
      return 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30';
    default:
      return 'bg-slate-500/20 text-slate-400 border-slate-500/30';
  }
};

const formatRoomType = (type: string) => {
  return type.charAt(0).toUpperCase() + type.slice(1);
};

export function RoomSelector({
  rooms,
  value,
  onChange,
  multiple = false,
  placeholder = 'Select a room...',
  required = false,
  label,
}: RoomSelectorProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);

  const selectedIds = useMemo(
    () => (Array.isArray(value) ? value : value ? [value] : []),
    [value]
  );

  const selectedRooms = useMemo(
    () => rooms.filter((room) => selectedIds.includes(room._id)),
    [rooms, selectedIds]
  );

  const selectedRoom = !multiple
    ? rooms.find((room) => room._id === (Array.isArray(value) ? value[0] : value))
    : undefined;

  // Close on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
        setSearchQuery('');
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [isOpen]);

  // Close on escape
  useEffect(() => {
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && isOpen) {
        setIsOpen(false);
        setSearchQuery('');
      }
    };

    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [isOpen]);

  const filteredRooms = searchQuery
    ? rooms.filter(
        (room) =>
          room.roomNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
          room.type.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : rooms;

  const handleSelect = (roomId: string) => {
    if (multiple) {
      const isSelected = selectedIds.includes(roomId);
      const next = isSelected
        ? selectedIds.filter((id) => id !== roomId)
        : [...selectedIds, roomId];
      onChange(next);
      // In multi-select mode, keep dropdown open to allow more selections
      setSearchQuery('');
    } else {
      onChange(roomId);
      setIsOpen(false);
      setSearchQuery('');
    }
  };

  const handleClearAll = () => {
    onChange(multiple ? [] : '');
  };

  return (
    <div ref={containerRef} className="relative">
      {label && (
        <label className="block text-sm font-medium text-slate-300 mb-2">
          {label} {required && <span className="text-red-400">*</span>}
        </label>
      )}

      {/* Trigger Button */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={`w-full pl-12 pr-10 py-2.5 sm:py-3 bg-slate-800 border border-slate-700 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/50 transition-all min-h-[44px] text-left hover:border-slate-600 relative ${
          selectedIds.length === 0 ? 'text-slate-500' : 'text-white'
        }`}
      >
        <Building2 className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 pointer-events-none z-10" />
        <span className="block truncate">
          {multiple ? (
            selectedRooms.length > 0 ? (
              <span className="flex items-center flex-wrap gap-2">
                {selectedRooms.slice(0, 3).map((room) => (
                  <span
                    key={room._id}
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium border ${getRoomTypeColor(
                      room.type
                    )}`}
                  >
                    {getRoomTypeIcon(room.type)}
                    <span>{room.roomNumber}</span>
                  </span>
                ))}
                {selectedRooms.length > 3 && (
                  <span className="text-xs text-slate-400">
                    +{selectedRooms.length - 3} more
                  </span>
                )}
              </span>
            ) : (
              placeholder
            )
          ) : selectedRoom ? (
            <span className="flex items-center gap-2">
              <span
                className={`px-2 py-0.5 rounded-md text-xs font-medium border ${getRoomTypeColor(
                  selectedRoom.type
                )}`}
              >
                {getRoomTypeIcon(selectedRoom.type)}
                <span className="ml-1">{selectedRoom.roomNumber}</span>
              </span>
              <span className="text-slate-300">
                {formatRoomType(selectedRoom.type)} • ₹
                {selectedRoom.pricePerNight.toLocaleString()}/night
              </span>
            </span>
          ) : (
            placeholder
          )}
        </span>
        {/* Clear button in multi-select mode */}
        {multiple && selectedIds.length > 0 && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleClearAll();
            }}
            className="absolute right-9 top-1/2 -translate-y-1/2 p-1 rounded-full text-slate-400 hover:text-slate-200 hover:bg-slate-700 transition-colors"
            aria-label="Clear selected rooms"
          >
            <X className="w-3 h-3" />
          </button>
        )}
        <ChevronDown
          className={`absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 pointer-events-none transition-transform ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      </button>

      {/* Dropdown */}
      {isOpen && (
        <div className="absolute z-50 mt-2 w-full bg-slate-800 border border-slate-700 rounded-xl shadow-2xl overflow-hidden">
          {/* Search Bar */}
          <div className="p-3 border-b border-slate-700">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by room number or type..."
                className="w-full pl-10 pr-4 py-2 bg-slate-900 border border-slate-600 rounded-lg text-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                autoFocus
              />
            </div>
          </div>

          {/* Room Grid */}
          <div className="p-3 max-h-96 overflow-y-auto">
            {filteredRooms.length === 0 ? (
              <div className="px-4 py-8 text-center">
                <Building2 className="w-12 h-12 text-slate-600 mx-auto mb-2" />
                <p className="text-sm text-slate-400">No rooms found</p>
                {searchQuery && (
                  <p className="text-xs text-slate-500 mt-1">Try a different search term</p>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {filteredRooms.map((room) => (
                  <button
                    key={room._id}
                    type="button"
                    onClick={() => handleSelect(room._id)}
                    className={`group relative p-3 rounded-lg border-2 transition-all text-left ${
                      selectedIds.includes(room._id)
                        ? 'border-emerald-500 bg-emerald-500/10 shadow-lg shadow-emerald-500/20'
                        : 'border-slate-700 bg-slate-900/50 hover:border-slate-600 hover:bg-slate-900'
                    }`}
                  >
                    {/* Selected Indicator */}
                    {selectedIds.includes(room._id) && (
                      <div className="absolute top-2 right-2">
                        <div className="w-5 h-5 bg-emerald-500 rounded-full flex items-center justify-center">
                          <Check className="w-3 h-3 text-white" />
                        </div>
                      </div>
                    )}

                    {/* Room Number & Type */}
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <span className={`px-2 py-1 rounded-md text-xs font-semibold border flex items-center gap-1 ${getRoomTypeColor(room.type)}`}>
                          {getRoomTypeIcon(room.type)}
                          <span>{room.roomNumber}</span>
                        </span>
                      </div>
                    </div>

                    {/* Room Type */}
                    <div className="mb-2">
                      <p
                        className={`text-sm font-medium ${
                          selectedIds.includes(room._id)
                            ? 'text-emerald-400'
                            : 'text-slate-300'
                        }`}
                      >
                        {formatRoomType(room.type)} Room
                      </p>
                    </div>

                    {/* Price */}
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-xs text-slate-400 mb-0.5">Price per night</p>
                        <p
                          className={`text-lg font-bold ${
                            selectedIds.includes(room._id)
                              ? 'text-emerald-400'
                              : 'text-white'
                          }`}
                        >
                          ₹{room.pricePerNight.toLocaleString()}
                        </p>
                      </div>
                      {selectedIds.includes(room._id) && (
                        <div className="text-emerald-400">
                          <Check className="w-5 h-5" />
                        </div>
                      )}
                    </div>

                    {/* Hover Effect */}
                    {!selectedIds.includes(room._id) && (
                      <div className="absolute inset-0 rounded-lg bg-gradient-to-br from-emerald-500/0 to-emerald-500/0 group-hover:from-emerald-500/5 group-hover:to-emerald-500/10 transition-all pointer-events-none" />
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Footer Info */}
          {filteredRooms.length > 0 && (
            <div className="px-3 py-2 border-t border-slate-700 bg-slate-900/50">
              <p className="text-xs text-slate-400 text-center">
                {filteredRooms.length} room{filteredRooms.length !== 1 ? 's' : ''} available
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
