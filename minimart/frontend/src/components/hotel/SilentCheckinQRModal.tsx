import { useState, useEffect } from 'react';
import { X, QrCode, Copy, Check } from 'lucide-react';
import QRCodeSVG from 'react-qr-code';
import { hotel } from '../../lib/api';
import showToast from '../../lib/toast';

interface SilentCheckinQRModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function SilentCheckinQRModal({ isOpen, onClose }: SilentCheckinQRModalProps) {
  const [qrUrl, setQrUrl] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (isOpen && !qrUrl) {
      generateQR();
    }
  }, [isOpen]);

  const generateQR = async () => {
    try {
      setLoading(true);
      const { url } = await hotel.silentCheckin.generateToken();
      setQrUrl(url);
    } catch (error) {
      console.error('Failed to generate QR:', error);
      showToast.error('Failed to generate QR code');
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(qrUrl);
      setCopied(true);
      showToast.success('URL copied to clipboard');
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      showToast.error('Failed to copy URL');
    }
  };

  if (!isOpen) return null;

  return (
    <div 
      className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4 mt-0"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div className="bg-slate-900 rounded-2xl w-full max-w-md border border-slate-700 shadow-2xl overflow-hidden">
        <div className="p-6 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/20 flex items-center justify-center">
              <QrCode className="w-5 h-5 text-emerald-400" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white">Silent Check-In</h2>
              <p className="text-sm text-slate-400">Scan QR code to check-in</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-12">
              <div className="w-10 h-10 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin mb-4" />
              <p className="text-slate-400">Generating QR code...</p>
            </div>
          ) : qrUrl ? (
            <>
              <div className="flex flex-col items-center space-y-4">
                <div className="bg-white p-4 rounded-xl flex items-center justify-center">
                  <QRCodeSVG value={qrUrl} size={256} />
                </div>
                <p className="text-sm text-slate-300 text-center max-w-sm">
                  Ask guest to scan this QR code and complete their check-in form.
                </p>
              </div>

              <div className="pt-4 border-t border-slate-800">
                <label className="block text-sm font-medium text-slate-300 mb-2">Share URL</label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={qrUrl}
                    readOnly
                    className="flex-1 px-4 py-2.5 bg-slate-800 border border-slate-700 rounded-lg text-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                  />
                  <button
                    onClick={handleCopy}
                    className="px-4 py-2.5 bg-emerald-500 hover:bg-emerald-600 text-white rounded-lg transition-colors flex items-center justify-center gap-2 min-w-[44px] min-h-[44px]"
                    title={copied ? 'Copied!' : 'Copy URL'}
                  >
                    {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            </>
          ) : (
            <div className="flex flex-col items-center justify-center py-12">
              <p className="text-slate-400">Failed to generate QR code</p>
              <button
                onClick={generateQR}
                className="mt-4 px-4 py-2 bg-emerald-500 hover:bg-emerald-600 text-white rounded-lg transition-colors"
              >
                Retry
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default SilentCheckinQRModal;

