
import React, { useState, useRef } from 'react';
import { Property } from '../types';

interface PropertyCardProps {
  property: Property;
  onClick: (property: Property) => void;
  onCompare: () => void;
  isComparing: boolean;
}

const PropertyCard: React.FC<PropertyCardProps> = ({ property, onClick, onCompare, isComparing }) => {
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [isImageLoading, setIsImageLoading] = useState(true);

  const formattedPrice = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(property.price);

  const nextImage = (e?: React.MouseEvent | React.TouchEvent) => {
    e?.stopPropagation();
    if (property.images.length <= 1) return;
    setIsImageLoading(true);
    setCurrentImageIndex((prev) => (prev + 1) % property.images.length);
  };

  const prevImage = (e?: React.MouseEvent | React.TouchEvent) => {
    e?.stopPropagation();
    if (property.images.length <= 1) return;
    setIsImageLoading(true);
    setCurrentImageIndex((prev) => (prev - 1 + property.images.length) % property.images.length);
  };

  return (
    <div 
      className="bg-[var(--bg-card)] border border-[var(--border-color)] rounded-[2.5rem] overflow-hidden group hover:border-emerald-500/30 transition-all duration-500 cursor-pointer shadow-xl hover:shadow-[0_40px_80px_-20px_rgba(16,185,129,0.18)] hover:-translate-y-4 hover:scale-[1.03] flex flex-col relative"
      onClick={() => onClick(property)}
    >
      {/* Compare Toggle */}
      <button 
        onClick={(e) => { e.stopPropagation(); onCompare(); }}
        className={`absolute top-6 right-6 z-40 p-3 rounded-2xl border transition-all duration-300 shadow-xl ${
          isComparing 
            ? 'bg-emerald-500 border-emerald-500 text-black shadow-emerald-500/20' 
            : 'bg-white/40 dark:bg-black/40 backdrop-blur-xl border-white/20 dark:border-white/10 text-white hover:border-emerald-500/50'
        }`}
        title={isComparing ? "Remove from comparison" : "Add to comparison"}
      >
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          {isComparing ? (
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7" />
          ) : (
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M12 4v16m8-8H4" />
          )}
        </svg>
      </button>

      <div className="relative h-72 overflow-hidden bg-slate-200 dark:bg-slate-950">
        {isImageLoading && (
          <div className="absolute inset-0 bg-slate-100 dark:bg-slate-900 z-20 flex items-center justify-center">
            <div className="w-full h-full bg-gradient-to-r from-transparent via-white/20 dark:via-white/5 to-transparent animate-[shimmer_2s_infinite]" />
          </div>
        )}
        <img 
          src={property.images[currentImageIndex]} 
          alt={property.address} 
          loading="lazy"
          onLoad={() => setIsImageLoading(false)}
          className={`w-full h-full object-cover transition-all duration-1000 group-hover:scale-125 group-hover:blur-[2px] ${isImageLoading ? 'opacity-0' : 'opacity-100'}`}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-900/60 dark:from-slate-950 via-transparent to-transparent opacity-90" />
        
        <div className="absolute inset-0 flex justify-between items-center px-4 opacity-0 group-hover:opacity-100 transition-all duration-300 hidden md:flex">
          <button onClick={prevImage} className="p-3.5 bg-white/40 dark:bg-black/40 backdrop-blur-xl rounded-2xl hover:bg-emerald-500 hover:text-black transition-all border border-white/20 dark:border-white/10 text-white">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M15 19l-7-7 7-7" /></svg>
          </button>
          <button onClick={nextImage} className="p-3.5 bg-white/40 dark:bg-black/40 backdrop-blur-xl rounded-2xl hover:bg-emerald-500 hover:text-black transition-all border border-white/20 dark:border-white/10 text-white">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M9 5l7 7-7 7" /></svg>
          </button>
        </div>

        <div className="absolute top-6 left-6 flex gap-3 z-30">
          <span className="px-3.5 py-1 bg-emerald-500 text-black text-[9px] font-black uppercase tracking-[0.15em] rounded-lg shadow-lg">
            {property.status}
          </span>
        </div>
      </div>
      
      <div className="p-8 flex-1 flex flex-col relative z-10">
        <div className="mb-7">
          <h3 className="text-3xl font-black text-[var(--text-main)] tracking-tighter mb-1.5 group-hover:text-emerald-500 transition-colors">{formattedPrice}</h3>
          <p className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-[0.25em] truncate">{property.address}</p>
        </div>
        <div className="grid grid-cols-3 gap-3.5 mt-auto">
          <div className="bento-inner p-4 rounded-2xl text-center">
            <span className="block text-base font-black text-[var(--text-main)] mb-0.5">{property.beds}</span>
            <span className="text-[9px] text-slate-500 dark:text-slate-600 font-bold uppercase tracking-widest">Beds</span>
          </div>
          <div className="bento-inner p-4 rounded-2xl text-center">
            <span className="block text-base font-black text-[var(--text-main)] mb-0.5">{property.baths}</span>
            <span className="text-[9px] text-slate-500 dark:text-slate-600 font-bold uppercase tracking-widest">Baths</span>
          </div>
          <div className="bento-inner p-4 rounded-2xl text-center">
            <span className="block text-base font-black text-[var(--text-main)] mb-0.5">{Math.round(property.sqft/1000 * 10) / 10}k</span>
            <span className="text-[9px] text-slate-500 dark:text-slate-600 font-bold uppercase tracking-widest">Sqft</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PropertyCard;
