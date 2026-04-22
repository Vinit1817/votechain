import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, QrCode, Share2, Copy, Check, Download } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';

export function QRShareModal({ isOpen, onClose, url, title }) {
  const [copied, setCopied] = React.useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    const svg = document.getElementById('election-qr');
    const svgData = new XMLSerializer().serializeToString(svg);
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const img = new Image();
    img.onload = () => {
      canvas.width = img.width + 40;
      canvas.height = img.height + 40;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 20, 20);
      const pngFile = canvas.toDataURL('image/png');
      const downloadLink = document.createElement('a');
      downloadLink.download = `votechain-qr-${title.replace(/\s+/g, '-').toLowerCase()}.png`;
      downloadLink.href = pngFile;
      downloadLink.click();
    };
    img.src = 'data:image/svg+xml;base64,' + btoa(svgData);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-navy-950/80 backdrop-blur-sm"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            className="relative w-full max-w-sm glass-card border-purple p-0 overflow-hidden shadow-2xl"
          >
            <div className="p-6 border-b border-glass flex justify-between items-center bg-purple-gradient/5">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-indigo-500/20 text-indigo-400">
                  <Share2 className="w-5 h-5" />
                </div>
                <h2 className="text-xl font-bold text-white">Share Election</h2>
              </div>
              <button 
                onClick={onClose}
                className="p-1.5 rounded-lg hover:bg-white/10 text-slate-400 hover:text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-8 text-center space-y-8">
              <div className="space-y-2">
                <h3 className="text-sm font-black uppercase tracking-widest text-slate-500">Scan QR Code</h3>
                <p className="text-xs text-slate-400">Scan this code to quickly access the voting page on mobile.</p>
              </div>

              <div className="flex justify-center">
                <div className="p-4 bg-white rounded-2xl shadow-[0_0_50px_rgba(124,58,237,0.2)]">
                  <QRCodeSVG
                    id="election-qr"
                    value={url}
                    size={200}
                    level="H"
                    includeMargin={false}
                    imageSettings={{
                      src: "/votechain-logo.svg",
                      x: undefined,
                      y: undefined,
                      height: 40,
                      width: 40,
                      excavate: true,
                    }}
                  />
                </div>
              </div>

              <div className="space-y-4">
                <div className="flex gap-2 p-1.5 bg-white/5 rounded-xl border border-glass">
                  <input
                    type="text"
                    readOnly
                    value={url}
                    className="flex-1 bg-transparent border-none text-[10px] text-slate-400 px-3 font-mono focus:ring-0"
                  />
                  <button
                    onClick={handleCopy}
                    className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 transition-all flex items-center gap-2"
                  >
                    {copied ? <Check className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4" />}
                    <span className="text-[10px] font-bold uppercase">{copied ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>

                <button
                  onClick={handleDownload}
                  className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-400 text-xs font-bold uppercase tracking-widest border border-indigo-500/20 transition-all"
                >
                  <Download className="w-4 h-4" />
                  Download QR Image
                </button>
              </div>
            </div>
            
            <div className="p-4 bg-white/2 flex items-center justify-center gap-2">
              <QrCode className="w-3.5 h-3.5 text-slate-600" />
              <span className="text-[10px] uppercase font-black tracking-tighter text-slate-600">VoteChain Blockchain Protocol</span>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
