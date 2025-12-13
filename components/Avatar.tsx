import React, { useEffect, useRef, useState } from 'react';
import { getAudioAnalyser } from '../utils';

export const Avatar: React.FC = () => {
  const [mouthOpen, setMouthOpen] = useState(4); // Height in px
  const [isBlinking, setIsBlinking] = useState(false);
  const animationRef = useRef<number>(0);

  // Blink logic
  useEffect(() => {
    const blinkInterval = setInterval(() => {
      setIsBlinking(true);
      setTimeout(() => setIsBlinking(false), 200);
    }, 4000);
    return () => clearInterval(blinkInterval);
  }, []);

  // Lip Sync Logic
  useEffect(() => {
    const animate = () => {
      const analyser = getAudioAnalyser();
      if (analyser) {
        const dataArray = new Uint8Array(analyser.frequencyBinCount);
        analyser.getByteFrequencyData(dataArray);
        
        // Calculate volume for mouth opening
        let sum = 0;
        // Focus on lower frequencies for speech (indices 5 to 50 roughly)
        const startBin = 5;
        const endBin = 50;
        const count = endBin - startBin;
        
        for (let i = startBin; i < endBin; i++) {
          if (dataArray[i]) sum += dataArray[i];
        }
        const average = sum / count;
        
        // Map volume (0-255) to mouth height (4px - 30px)
        // Thresholding to remove noise
        const val = average > 10 ? average : 0;
        const targetHeight = 4 + (val / 255) * 35; 
        
        setMouthOpen(prev => prev + (targetHeight - prev) * 0.3); // Smooth interpolation
      } else {
        setMouthOpen(4);
      }
      animationRef.current = requestAnimationFrame(animate);
    };

    animationRef.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animationRef.current);
  }, []);

  return (
    <div className="relative w-32 h-32 mx-auto mb-6 scale-110">
      {/* Head */}
      <div className="w-full h-full bg-[#fcd5b5] rounded-[2.5rem] shadow-lg relative overflow-hidden border-4 border-[#e8c0a0]">
        
        {/* Hair */}
        <div className="absolute top-0 w-full h-12 bg-slate-800 rounded-b-2xl z-10"></div>
        
        {/* Hair details */}
        <div className="absolute top-0 left-4 w-6 h-14 bg-slate-800 rounded-full z-10 -rotate-12"></div>

        {/* Eyes */}
        <div className="absolute top-14 w-full flex justify-center gap-6 px-4 z-0">
          <div className={`bg-slate-900 rounded-full transition-all duration-100 ${isBlinking ? 'h-1 w-5 mt-3' : 'h-5 w-5'}`}>
            {!isBlinking && <div className="w-1.5 h-1.5 bg-white rounded-full ml-1 mt-1"></div>}
          </div>
          <div className={`bg-slate-900 rounded-full transition-all duration-100 ${isBlinking ? 'h-1 w-5 mt-3' : 'h-5 w-5'}`}>
            {!isBlinking && <div className="w-1.5 h-1.5 bg-white rounded-full ml-1 mt-1"></div>}
          </div>
        </div>

        {/* Glasses (Optional, adds character) */}
        <div className="absolute top-[3.2rem] w-full flex justify-center gap-3 px-2 z-0 opacity-20">
             <div className="w-9 h-9 border-2 border-black rounded-full"></div>
             <div className="w-9 h-9 border-2 border-black rounded-full"></div>
        </div>

        {/* Cheeks */}
        <div className="absolute top-20 left-3 w-5 h-2 bg-red-300 rounded-full opacity-50 blur-[2px]"></div>
        <div className="absolute top-20 right-3 w-5 h-2 bg-red-300 rounded-full opacity-50 blur-[2px]"></div>

        {/* Mouth */}
        <div className="absolute bottom-6 w-full flex justify-center">
          <div 
            style={{ height: `${mouthOpen}px` }}
            className="w-8 bg-[#502020] rounded-xl transition-all duration-75 flex justify-center items-center overflow-hidden shadow-inner"
          >
             {/* Tongue */}
             <div className="mt-auto w-4 h-2 bg-red-400 rounded-t-full translate-y-0.5"></div>
          </div>
        </div>
      </div>
      
      {/* Body/Neck Hint */}
      <div className="absolute -bottom-3 left-1/2 -translate-x-1/2 w-12 h-6 bg-blue-500 rounded-xl -z-10"></div>
    </div>
  );
};