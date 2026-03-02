/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useCallback } from 'react';
import { Camera, RefreshCw, Zap, Download, Layout, Shield, Cpu, Cloud, CheckCircle2, Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { transformToComic } from './services/geminiService';

export default function App() {
  const [step, setStep] = useState<'landing' | 'capture' | 'preview' | 'transforming' | 'result'>('landing');
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [resultImage, setResultImage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selectedHero, setSelectedHero] = useState<'Batman' | 'Superman'>('Batman');
  
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Handle camera lifecycle
  React.useEffect(() => {
    let currentStream: MediaStream | null = null;
    let isActive = true;

    const initCamera = async () => {
      if (step === 'capture') {
        try {
          const stream = await navigator.mediaDevices.getUserMedia({ 
            video: { 
              facingMode: 'user', 
              width: { ideal: 1280 }, 
              height: { ideal: 720 } 
            } 
          });
          
          if (!isActive) {
            stream.getTracks().forEach(track => track.stop());
            return;
          }

          currentStream = stream;
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
            // Ensure video plays
            try {
              await videoRef.current.play();
            } catch (playErr) {
              console.error("Video play error:", playErr);
            }
          }
        } catch (err) {
          if (isActive) {
            setError("Could not access camera. Please ensure permissions are granted and no other app is using it.");
            setStep('landing');
            console.error(err);
          }
        }
      }
    };

    initCamera();

    return () => {
      isActive = false;
      if (currentStream) {
        currentStream.getTracks().forEach(track => track.stop());
      }
    };
  }, [step]);

  const startCamera = () => {
    setStep('capture');
    setError(null);
  };

  const capturePhoto = () => {
    if (videoRef.current && canvasRef.current) {
      const context = canvasRef.current.getContext('2d');
      if (context) {
        canvasRef.current.width = videoRef.current.videoWidth;
        canvasRef.current.height = videoRef.current.videoHeight;
        context.drawImage(videoRef.current, 0, 0);
        const dataUrl = canvasRef.current.toDataURL('image/jpeg', 0.9);
        setCapturedImage(dataUrl);
        setStep('preview');
      }
    }
  };

  const handleTransform = async () => {
    if (!capturedImage) return;
    
    setStep('transforming');
    setError(null);
    
    try {
      const result = await transformToComic(capturedImage, selectedHero);
      setResultImage(result);
      setStep('result');
    } catch (err: any) {
      console.error("Transformation error:", err);
      if (err.message?.includes("Requested entity was not found")) {
        setError("API Key required for high-resolution generation. Please select a valid key.");
        const aiStudio = (window as any).aistudio;
        if (aiStudio) {
           aiStudio.openSelectKey();
        }
      } else if (err.message?.includes("safety filters")) {
        setError("The AI could not generate the image due to safety filters. Please try a different pose or lighting.");
      } else {
        setError(err.message || "Transformation failed. Please try again.");
      }
      setStep('preview');
    }
  };

  const downloadResult = () => {
    if (!resultImage) return;
    const link = document.createElement('a');
    link.href = resultImage;
    link.download = 'it-superhero-comic.png';
    link.click();
  };

  const reset = () => {
    setCapturedImage(null);
    setResultImage(null);
    setError(null);
    setStep('landing');
  };

  return (
    <div className="min-h-screen bg-zinc-950 font-sans selection:bg-orange-500 selection:text-white">
      {/* Background Decor */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none opacity-20 halftone"></div>
      <div className="fixed top-0 left-0 w-full h-full bg-[radial-gradient(circle_at_50%_50%,rgba(30,58,138,0.2),transparent_70%)] pointer-events-none"></div>

      <main className="relative z-10 max-w-5xl mx-auto px-6 py-12 min-h-screen flex flex-col">
        {/* Header */}
        <header className="flex justify-between items-center mb-12">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-orange-600 rounded-lg flex items-center justify-center comic-border rotate-[-3deg]">
              <Zap className="text-white fill-white" size={24} />
            </div>
            <h1 className="text-2xl font-comic tracking-wider uppercase text-white">IT HERO CREATOR</h1>
          </div>
          {step !== 'landing' && (
            <button 
              onClick={reset}
              className="text-zinc-400 hover:text-white transition-colors text-sm font-medium flex items-center gap-2"
            >
              <RefreshCw size={16} />
              START OVER
            </button>
          )}
        </header>

        <div className="flex-1 flex flex-col items-center justify-center">
          <AnimatePresence mode="wait">
            {step === 'landing' && (
              <motion.div 
                key="landing"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="text-center max-w-2xl"
              >
                <div className="mb-8 relative inline-block">
                  <div className="absolute -top-6 -right-6 bg-orange-500 text-black font-comic px-4 py-1 rounded rotate-12 comic-border text-xl">
                    NEW!
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="aspect-square bg-blue-900/40 rounded-2xl comic-border flex items-center justify-center overflow-hidden">
                       <Shield className="text-blue-400 w-20 h-20 opacity-50" />
                    </div>
                    <div className="aspect-square bg-orange-900/40 rounded-2xl comic-border flex items-center justify-center overflow-hidden">
                       <Cpu className="text-orange-400 w-20 h-20 opacity-50" />
                    </div>
                  </div>
                </div>
                
                <h2 className="text-5xl md:text-7xl font-comic mb-6 leading-tight tracking-tight text-white">
                  FROM <span className="text-orange-500">CODER</span> TO <span className="text-blue-500">HERO</span>
                </h2>
                <p className="text-zinc-400 text-lg mb-10 max-w-lg mx-auto">
                  Turn your daily IT grind into a legendary comic. Transform your profile into a high-res DevOps or Security champion.
                </p>
                
                <button 
                  onClick={startCamera}
                  className="group relative inline-flex items-center gap-3 bg-white text-black px-10 py-5 rounded-full font-comic text-2xl hover:bg-orange-500 hover:text-white transition-all duration-300 comic-border active:translate-y-1 active:shadow-none"
                >
                  <Camera size={28} />
                  CAPTURE & TRANSFORM
                </button>

                <div className="mt-12 flex flex-wrap justify-center gap-8 text-zinc-500 uppercase text-xs font-bold tracking-widest">
                  <div className="flex items-center gap-2"><Layout size={16} /> 4 PANELS</div>
                  <div className="flex items-center gap-2"><Zap size={16} /> 4K QUALITY</div>
                  <div className="flex items-center gap-2"><Cloud size={16} /> CLOUD POWERED</div>
                </div>
              </motion.div>
            )}

            {step === 'capture' && (
              <motion.div 
                key="capture"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 1.05 }}
                className="w-full max-w-3xl flex flex-col items-center"
              >
                <div className="relative w-full aspect-video bg-black rounded-3xl overflow-hidden comic-border bg-zinc-900">
                  <video 
                    ref={videoRef} 
                    autoPlay 
                    playsInline 
                    muted
                    className="w-full h-full object-cover mirror"
                  />
                  <div className="absolute inset-0 border-[20px] border-black/20 pointer-events-none"></div>
                  {/* Camera Overlay */}
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    <div className="w-64 h-80 border-2 border-dashed border-white/30 rounded-[100px]"></div>
                  </div>
                </div>
                
                <div className="mt-8 flex gap-6">
                  <button 
                    onClick={capturePhoto}
                    className="w-20 h-20 bg-white rounded-full flex items-center justify-center comic-border hover:bg-orange-500 group transition-all"
                  >
                    <div className="w-14 h-14 border-4 border-black rounded-full group-hover:bg-white transition-all"></div>
                  </button>
                </div>
                <p className="mt-4 text-zinc-500 font-comic tracking-widest uppercase">Strike a hero pose!</p>
              </motion.div>
            )}

            {step === 'preview' && (
              <motion.div 
                key="preview"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                className="w-full max-w-3xl flex flex-col items-center"
              >
                <div className="relative w-full aspect-video rounded-3xl overflow-hidden comic-border bg-zinc-900">
                  <img src={capturedImage!} alt="Captured" className="w-full h-full object-cover" />
                </div>
                
                <div className="mt-8 w-full max-w-md">
                  <p className="text-zinc-500 font-comic tracking-widest uppercase text-center mb-4">Choose Your Hero</p>
                  <div className="grid grid-cols-2 gap-4">
                    <button
                      onClick={() => setSelectedHero('Batman')}
                      className={`p-6 rounded-[2rem] border transition-all flex flex-col items-center gap-4 ${
                        selectedHero === 'Batman' 
                        ? 'border-zinc-500 bg-zinc-900/80 text-white shadow-[0_0_20px_rgba(255,255,255,0.05)]' 
                        : 'border-zinc-800 bg-zinc-950 text-zinc-500 hover:border-zinc-700'
                      }`}
                    >
                      <div className={`w-20 h-20 rounded-full overflow-hidden border-2 transition-all ${selectedHero === 'Batman' ? 'border-zinc-400 scale-110' : 'border-zinc-800 opacity-40'}`}>
                        <img 
                          src="https://cdn.pixabay.com/photo/2024/01/15/11/36/batman-8510022_1280.png" 
                          alt="Batman" 
                          className="w-full h-full object-cover"
                          referrerPolicy="no-referrer"
                        />
                      </div>
                      <span className="font-comic italic font-bold uppercase tracking-widest text-lg">Batman</span>
                    </button>
                    <button
                      onClick={() => setSelectedHero('Superman')}
                      className={`p-6 rounded-[2rem] border transition-all flex flex-col items-center gap-4 ${
                        selectedHero === 'Superman' 
                        ? 'border-blue-500 bg-zinc-900/80 text-white shadow-[0_0_20px_rgba(59,130,246,0.1)]' 
                        : 'border-zinc-800 bg-zinc-950 text-zinc-500 hover:border-zinc-700'
                      }`}
                    >
                      <div className={`w-20 h-20 rounded-full overflow-hidden border-2 transition-all ${selectedHero === 'Superman' ? 'border-blue-400 scale-110' : 'border-zinc-800 opacity-40'}`}>
                        <img 
                          src="https://www.shutterstock.com/image-photo/generate-realistic-superman-flying-sprite-600nw-2682127207.jpg" 
                          alt="Superman" 
                          className="w-full h-full object-cover"
                          referrerPolicy="no-referrer"
                        />
                      </div>
                      <span className="font-comic italic font-bold uppercase tracking-widest text-lg">Superman</span>
                    </button>
                  </div>
                  <p className="mt-4 text-zinc-600 text-[10px] text-center uppercase tracking-tighter">Note: Hero will be unmasked to keep your face 100% visible!</p>
                </div>
                
                {error && (
                  <div className="mt-6 p-4 bg-red-900/30 border border-red-500/50 rounded-xl text-red-200 text-sm flex items-center gap-3">
                    <Zap size={16} className="shrink-0" />
                    {error}
                  </div>
                )}

                <div className="mt-8 flex gap-4">
                  <button 
                    onClick={startCamera}
                    className="px-8 py-4 bg-zinc-800 text-white rounded-xl font-comic text-xl hover:bg-zinc-700 transition-all flex items-center gap-2"
                  >
                    <RefreshCw size={20} /> RETAKE
                  </button>
                  <button 
                    onClick={handleTransform}
                    className="px-10 py-4 bg-orange-600 text-white rounded-xl font-comic text-xl hover:bg-orange-500 transition-all comic-border flex items-center gap-2"
                  >
                    <Zap size={20} className="fill-white" /> TRANSFORM NOW
                  </button>
                </div>
              </motion.div>
            )}

            {step === 'transforming' && (
              <motion.div 
                key="transforming"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="text-center"
              >
                <div className="relative w-32 h-32 mx-auto mb-8">
                  <motion.div 
                    animate={{ rotate: 360 }}
                    transition={{ duration: 4, repeat: Infinity, ease: "linear" }}
                    className="absolute inset-0 border-4 border-dashed border-orange-500 rounded-full"
                  />
                  <div className="absolute inset-0 flex items-center justify-center">
                    <Loader2 className="text-orange-500 animate-spin" size={48} />
                  </div>
                </div>
                <h3 className="text-4xl font-comic text-white mb-4 uppercase tracking-widest">Compiling Your Legend...</h3>
                <div className="space-y-2 text-zinc-500 font-medium">
                  <motion.p 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.5 }}
                  >Initializing Hero Environment...</motion.p>
                  <motion.p 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 1.5 }}
                  >Optimizing Comic Assets...</motion.p>
                  <motion.p 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 2.5 }}
                  >Deploying to Production Cloud...</motion.p>
                </div>
              </motion.div>
            )}

            {step === 'result' && (
              <motion.div 
                key="result"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="w-full max-w-5xl flex flex-col items-center"
              >
                <div className="relative w-full bg-white p-4 comic-border mb-8">
                  <img src={resultImage!} alt="Comic Result" className="w-full h-auto shadow-2xl" />
                  <div className="absolute -top-4 -left-4 bg-orange-600 text-white px-6 py-2 font-comic text-2xl rotate-[-2deg] comic-border">
                    MISSION ACCOMPLISHED!
                  </div>
                </div>

                <div className="flex flex-wrap justify-center gap-4">
                  <button 
                    onClick={downloadResult}
                    className="px-8 py-4 bg-emerald-600 text-white rounded-xl font-comic text-xl hover:bg-emerald-500 transition-all comic-border flex items-center gap-2"
                  >
                    <Download size={20} /> DOWNLOAD 4K COMIC
                  </button>
                  <button 
                    onClick={reset}
                    className="px-8 py-4 bg-zinc-800 text-white rounded-xl font-comic text-xl hover:bg-zinc-700 transition-all flex items-center gap-2"
                  >
                    <RefreshCw size={20} /> CREATE ANOTHER
                  </button>
                </div>
                
                <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6 w-full">
                   <div className="p-6 bg-zinc-900/50 rounded-2xl border border-white/5 flex flex-col items-center text-center">
                      <Cpu className="text-orange-500 mb-3" size={32} />
                      <h4 className="font-comic text-lg text-white mb-2">ROOT ACCESS</h4>
                      <p className="text-zinc-500 text-sm">Your developer identity has been successfully transformed.</p>
                   </div>
                   <div className="p-6 bg-zinc-900/50 rounded-2xl border border-white/5 flex flex-col items-center text-center">
                      <Shield className="text-blue-500 mb-3" size={32} />
                      <h4 className="font-comic text-lg text-white mb-2">SECURE DEPLOY</h4>
                      <p className="text-zinc-500 text-sm">Hero assets are encrypted and ready for the cloud.</p>
                   </div>
                   <div className="p-6 bg-zinc-900/50 rounded-2xl border border-white/5 flex flex-col items-center text-center">
                      <Zap className="text-yellow-500 mb-3" size={32} />
                      <h4 className="font-comic text-lg text-white mb-2">ZERO LATENCY</h4>
                      <p className="text-zinc-500 text-sm">High-performance comic panels generated in real-time.</p>
                   </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Footer */}
       
      </main>

      <canvas ref={canvasRef} className="hidden" />
      
      <style>{`
        .mirror {
          transform: scaleX(-1);
        }
      `}</style>
    </div>
  );
}
