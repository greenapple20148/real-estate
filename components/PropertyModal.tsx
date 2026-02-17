
import React, { useEffect, useState } from 'react';
import { Property } from '../types';
import { analyzeProperty } from '../services/geminiService';

interface PropertyModalProps {
  property: Property | null;
  onClose: () => void;
}

const PriceHistoryChart: React.FC<{ history: Property['priceHistory'] }> = ({ history }) => {
  if (!history || history.length === 0) {
    return (
      <div className="h-48 flex flex-col items-center justify-center bg-slate-100 dark:bg-white/5 border border-dashed border-slate-300 dark:border-white/10 rounded-[2rem] text-slate-500">
        <svg className="w-8 h-8 mb-3 opacity-20" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
        </svg>
        <span className="text-[10px] font-black uppercase tracking-widest">Historical Data Unavailable</span>
      </div>
    );
  }

  const prices = history.map(p => p.price);
  const minPrice = Math.min(...prices) * 0.95;
  const maxPrice = Math.max(...prices) * 1.05;
  const range = maxPrice - minPrice;
  const height = 150;
  const width = 400;

  const points = history.map((p, i) => {
    const x = (i / (history.length - 1)) * width;
    const y = height - ((p.price - minPrice) / range) * height;
    return `${x},${y}`;
  }).join(' ');

  const areaPoints = `${points} ${width},${height} 0,${height}`;

  return (
    <div className="relative pt-6">
      <div className="flex justify-between text-[8px] font-black text-slate-400 dark:text-slate-600 uppercase tracking-widest mb-4">
        <span>{history[0].date}</span>
        <span>{history[history.length - 1].date}</span>
      </div>
      <div className="relative">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto overflow-visible">
          <defs>
            <linearGradient id="chartGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#10b981" stopOpacity="0.2" />
              <stop offset="100%" stopColor="#10b981" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path d={`M ${areaPoints}`} fill="url(#chartGradient)" />
          <polyline
            fill="none"
            stroke="#10b981"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
            points={points}
          />
          {history.map((p, i) => {
            const x = (i / (history.length - 1)) * width;
            const y = height - ((p.price - minPrice) / range) * height;
            return (
              <circle key={i} cx={x} cy={y} r="4" fill="#10b981" className="hover:r-6 transition-all cursor-pointer" />
            );
          })}
        </svg>
      </div>
      <div className="flex justify-between mt-4">
        <div className="flex flex-col">
          <span className="text-[8px] font-black text-slate-500 uppercase tracking-widest">Growth</span>
          <span className="text-emerald-500 font-black text-sm">+{Math.round(((prices[prices.length-1] / prices[0]) - 1) * 100)}%</span>
        </div>
        <div className="flex flex-col items-end">
          <span className="text-[8px] font-black text-slate-500 uppercase tracking-widest">Market Status</span>
          <span className="text-[var(--text-main)] font-black text-sm uppercase tracking-tighter">Appreciating</span>
        </div>
      </div>
    </div>
  );
};

const PropertyModal: React.FC<PropertyModalProps> = ({ property, onClose }) => {
  const [aiAnalysis, setAiAnalysis] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (property) {
      setLoading(true);
      setAiAnalysis(null);
      analyzeProperty(property).then(analysis => {
        setAiAnalysis(analysis);
        setLoading(false);
      });
    }
  }, [property]);

  if (!property) return null;

  const formattedPrice = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(property.price);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 dark:bg-black/90 backdrop-blur-2xl animate-in fade-in duration-300">
      <div className="bg-[var(--bg-base)] border border-[var(--border-color)] rounded-[3rem] w-full max-w-7xl h-[92vh] overflow-hidden flex flex-col md:flex-row shadow-2xl animate-in zoom-in duration-500">
        
        {/* Left: Media Scroll */}
        <div className="w-full md:w-[60%] h-80 md:h-auto overflow-y-auto custom-scrollbar flex flex-col gap-2 p-2 bg-slate-200 dark:bg-slate-950">
          {property.images.map((img, i) => (
            <div key={i} className="min-h-[400px] w-full bg-slate-300 dark:bg-slate-900 rounded-3xl overflow-hidden">
              <img 
                src={img} 
                alt={`View ${i + 1}`} 
                loading="lazy"
                className="w-full h-auto object-cover" 
              />
            </div>
          ))}
        </div>

        {/* Right: Info Area */}
        <div className="w-full md:w-[40%] p-10 md:p-14 overflow-y-auto custom-scrollbar flex flex-col bg-slate-50 dark:bg-slate-900/40">
          <div className="flex justify-between items-start mb-12">
            <div>
              <div className="flex gap-3 mb-4">
                <span className="px-3 py-1 bg-emerald-500 text-black text-[9px] font-black uppercase tracking-widest rounded-lg shadow-sm">{property.status}</span>
                <span className="px-3 py-1 bg-slate-200 dark:bg-white/5 text-slate-500 dark:text-slate-400 text-[9px] font-black uppercase tracking-widest rounded-lg border border-slate-300 dark:border-white/10">{property.type}</span>
              </div>
              <h2 className="text-6xl font-black text-[var(--text-main)] tracking-tighter mb-2">{formattedPrice}</h2>
              <p className="text-lg text-slate-500 dark:text-slate-400 font-bold uppercase tracking-tight">{property.address}</p>
            </div>
            <button onClick={onClose} className="p-4 bg-slate-200 dark:bg-white/5 hover:bg-emerald-500 hover:text-black text-slate-600 dark:text-slate-400 rounded-2xl transition-all border border-slate-300 dark:border-white/10">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M6 18L18 6M6 6l12 12" /></svg>
            </button>
          </div>

          {/* Bento Details */}
          <div className="grid grid-cols-3 gap-4 mb-8">
            <div className="bento-inner p-6 rounded-3xl text-center">
              <span className="block text-2xl font-black text-[var(--text-main)]">{property.beds}</span>
              <span className="text-[10px] text-slate-500 dark:text-slate-600 font-black uppercase tracking-widest">Beds</span>
            </div>
            <div className="bento-inner p-6 rounded-3xl text-center border-x border-[var(--border-color)]">
              <span className="block text-2xl font-black text-[var(--text-main)]">{property.baths}</span>
              <span className="text-[10px] text-slate-500 dark:text-slate-600 font-black uppercase tracking-widest">Baths</span>
            </div>
            <div className="bento-inner p-6 rounded-3xl text-center">
              <span className="block text-2xl font-black text-[var(--text-main)]">{property.sqft.toLocaleString()}</span>
              <span className="text-[10px] text-slate-500 dark:text-slate-600 font-black uppercase tracking-widest">Sqft</span>
            </div>
          </div>

          {/* Price History Section */}
          <div className="mb-14">
            <h4 className="text-[10px] font-black text-slate-500 dark:text-slate-600 uppercase tracking-[0.3em] mb-6 flex items-center justify-between">
              Price Evaluation
              <span className="px-2 py-0.5 bg-slate-200 dark:bg-white/5 border border-slate-300 dark:border-white/10 rounded-md text-[8px] text-slate-500">Past 5 Years</span>
            </h4>
            <PriceHistoryChart history={property.priceHistory} />
          </div>

          {/* AI Synthesis */}
          <div className="mb-14">
            <h4 className="text-[10px] font-black text-emerald-500 uppercase tracking-[0.3em] mb-6 flex items-center gap-4">
              <span className="w-10 h-0.5 bg-emerald-500/20"></span> AI Perspective
            </h4>
            <div className="bg-emerald-500/5 dark:bg-emerald-500/5 rounded-[2.5rem] p-10 border border-emerald-500/10">
              {loading ? (
                <div className="space-y-4 animate-pulse">
                  <div className="h-4 bg-slate-200 dark:bg-white/5 rounded-full w-full"></div>
                  <div className="h-4 bg-slate-200 dark:bg-white/5 rounded-full w-5/6"></div>
                </div>
              ) : (
                <div className="text-slate-700 dark:text-slate-300 text-sm leading-relaxed font-bold whitespace-pre-wrap">
                  {aiAnalysis || "Aggregating market intelligence..."}
                </div>
              )}
            </div>
          </div>

          {/* Description Section */}
          <div className="mb-14">
            <h4 className="text-[10px] font-black text-slate-500 dark:text-slate-600 uppercase tracking-[0.3em] mb-6">Description</h4>
            <p className="text-slate-600 dark:text-slate-400 text-base leading-relaxed font-medium">
              {property.description}
            </p>
          </div>

          {/* Features Section */}
          <div className="mb-14">
            <h4 className="text-[10px] font-black text-slate-500 dark:text-slate-600 uppercase tracking-[0.3em] mb-6">Amenities & Features</h4>
            <div className="flex flex-wrap gap-3">
              {property.features.length > 0 ? property.features.map((feature, idx) => (
                <span key={idx} className="px-4 py-2 bg-slate-200 dark:bg-white/5 border border-slate-300 dark:border-white/10 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-300 whitespace-nowrap">
                  {feature}
                </span>
              )) : (
                <span className="text-slate-400 dark:text-slate-600 text-xs italic">No specific features listed.</span>
              )}
            </div>
          </div>

          <div className="mt-auto grid grid-cols-1 gap-4 pt-10">
            <button className="py-6 bg-emerald-500 hover:bg-emerald-400 text-black font-black text-lg uppercase tracking-widest rounded-2xl transition-all shadow-xl shadow-emerald-500/20 active:scale-95">
              Request Exclusive Tour
            </button>
            <button className="py-6 bg-slate-200 dark:bg-white/5 hover:bg-slate-300 dark:hover:bg-white/10 text-[var(--text-main)] font-black text-lg uppercase tracking-widest rounded-2xl transition-all border border-slate-300 dark:border-white/10">
              Chat With Expert
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PropertyModal;
