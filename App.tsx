import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Screen, PronunciationResult, Lesson, ChatMessage, VocabCard } from './types';
import { GeminiService } from './services/geminiService';
import { blobToBase64, speakText, initAudio } from './utils';
import { MicButton } from './components/MicButton';
import { Avatar } from './components/Avatar';

const HomeScreen: React.FC<{ setScreen: (s: Screen) => void }> = ({ setScreen }) => (
  <div className="flex flex-col h-full p-6 space-y-6 overflow-y-auto">
    <header className="mb-4">
      <h1 className="text-4xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-purple-400">
        Soulingo
      </h1>
      <p className="text-slate-400 mt-1">AI Language Companion</p>
    </header>

    <div className="grid grid-cols-1 gap-4">
      <MenuButton 
        title="🎙️ Speaking Practice" 
        subtitle="Improve your accent"
        color="from-blue-600 to-indigo-700"
        onClick={() => setScreen(Screen.PRACTICE)} 
      />
      <MenuButton 
        title="📚 AI Lessons" 
        subtitle="Personalized learning"
        color="from-purple-600 to-pink-700"
        onClick={() => setScreen(Screen.LESSON)} 
      />
      <MenuButton 
        title="💬 AI Chat Teacher" 
        subtitle="Conversation practice"
        color="from-emerald-600 to-teal-700"
        onClick={() => setScreen(Screen.CHAT)} 
      />
      <MenuButton 
        title="📖 Quick Vocab" 
        subtitle="Learn new words"
        color="from-orange-500 to-amber-600"
        onClick={() => setScreen(Screen.VOCAB)} 
      />
    </div>

    <div className="mt-auto bg-slate-800 p-4 rounded-xl border border-slate-700">
      <h3 className="text-sm font-semibold text-slate-300 uppercase tracking-wider mb-2">Daily Progress</h3>
      <div className="flex justify-between items-center text-xs text-slate-400">
        <span>Exercises</span>
        <span>0/5</span>
      </div>
      <div className="w-full bg-slate-700 h-2 rounded-full mt-2">
        <div className="bg-blue-500 h-2 rounded-full w-0"></div>
      </div>
    </div>
  </div>
);

const MenuButton = ({ title, subtitle, color, onClick }: any) => (
  <button 
    onClick={onClick}
    className={`p-6 rounded-2xl bg-gradient-to-br ${color} text-left shadow-lg transform transition-transform hover:scale-[1.02] active:scale-95`}
  >
    <h2 className="text-xl font-bold text-white">{title}</h2>
    <p className="text-white/80 text-sm mt-1">{subtitle}</p>
  </button>
);

const PracticeScreen: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const [isRecording, setIsRecording] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [result, setResult] = useState<PronunciationResult | null>(null);
  const [transcribedText, setTranscribedText] = useState("");
  const [targetText, setTargetText] = useState(""); // Empty default
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  
  useEffect(() => {
    initAudio();
  }, []);

  const startRecording = async () => {
    if(!targetText.trim()) {
      alert("Please enter text to practice first!");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaRecorderRef.current = new MediaRecorder(stream, { mimeType: 'audio/webm;codecs=opus' });
      chunksRef.current = [];

      mediaRecorderRef.current.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      mediaRecorderRef.current.onstop = async () => {
        const audioBlob = new Blob(chunksRef.current, { type: 'audio/webm;codecs=opus' });
        handleAnalysis(audioBlob);
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorderRef.current.start();
      setIsRecording(true);
      setTranscribedText("");
      setResult(null);
    } catch (err) {
      console.error("Mic access denied", err);
      alert("Please allow microphone access.");
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const handleAnalysis = async (blob: Blob) => {
    setAnalyzing(true);
    try {
      const base64 = await blobToBase64(blob);
      
      // Parallel execution: Get STT and Analysis
      const [analysis, transcription] = await Promise.all([
        GeminiService.analyzeSpeech(base64, targetText),
        GeminiService.speechToText(base64)
      ]);
      
      setResult(analysis);
      setTranscribedText(transcription);
    } catch (e) {
      console.error(e);
      alert("Failed to analyze speech. Check console/API Key.");
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <div className="flex flex-col h-full p-6 bg-slate-900">
      <BackButton onClick={onBack} label="Practice" />
      
      <div className="flex-1 flex flex-col items-center justify-start space-y-6 overflow-y-auto">
        <div className="w-full flex justify-center py-4">
           <Avatar />
        </div>

        <div className="text-center space-y-2 w-full">
          <label className="text-slate-400 text-sm uppercase tracking-widest block text-left mb-1">
            Target Text (Type what to say)
          </label>
          <div className="relative">
            <textarea 
              value={targetText}
              onChange={(e) => setTargetText(e.target.value)}
              placeholder="e.g. Hello, how are you today?"
              className="w-full bg-slate-800 p-4 rounded-2xl border border-slate-700 text-white focus:ring-2 focus:ring-blue-500 outline-none resize-none h-24"
            />
            {targetText && (
              <button 
                onClick={() => speakText(targetText)}
                className="absolute bottom-3 right-3 text-blue-300 hover:text-white bg-slate-700 p-2 rounded-full"
                title="Listen"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" /></svg>
              </button>
            )}
          </div>
        </div>

        {/* STT Feedback Area - What the AI Heard */}
        <div className="w-full min-h-[60px] bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col gap-2">
           <span className="text-xs text-slate-500 uppercase font-bold">AI Heard:</span>
           {analyzing ? (
              <span className="text-slate-400 animate-pulse italic">Listening & analyzing...</span>
           ) : transcribedText ? (
              <p className="text-white font-medium">"{transcribedText}"</p>
           ) : (
              <p className="text-slate-600 text-sm italic">Record your voice to see transcription here...</p>
           )}
        </div>

        {!result ? (
          <div className="flex flex-col items-center gap-4 w-full mt-4">
             <MicButton 
                isRecording={isRecording} 
                onPress={isRecording ? stopRecording : startRecording}
                disabled={analyzing} 
             />
             {!analyzing && <p className="text-slate-500 text-sm">{isRecording ? "Tap to Stop" : "Tap to Record"}</p>}
          </div>
        ) : (
          <div className="w-full bg-slate-800 p-6 rounded-2xl animate-fade-in border border-slate-700">
            <div className="flex justify-between items-center mb-4">
              <span className="text-slate-400">Score</span>
              <span className={`text-2xl font-bold ${result.score > 80 ? 'text-green-400' : 'text-yellow-400'}`}>
                {result.score}/100
              </span>
            </div>
            
            <p className="text-white mb-4 italic">"{result.feedback}"</p>
            {result.tips.length > 0 && (
              <div className="bg-slate-900/50 p-3 rounded-lg border border-slate-700/50">
                <p className="text-xs text-slate-400 uppercase mb-1">Tip</p>
                <p className="text-sm text-slate-200">{result.tips[0]}</p>
              </div>
            )}
            <button 
              onClick={() => setResult(null)}
              className="w-full mt-6 py-3 bg-slate-700 hover:bg-slate-600 rounded-xl font-semibold transition-colors"
            >
              Try Again
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

const LessonScreen: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const [lesson, setLesson] = useState<Lesson | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadLesson();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadLesson = async () => {
    setLoading(true);
    try {
      const data = await GeminiService.generateLesson("Travel Greetings");
      setLesson(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-full p-6 overflow-hidden">
      <BackButton onClick={onBack} label="Lessons" />
      
      {loading || !lesson ? (
        <div className="flex-1 flex flex-col items-center justify-center space-y-4">
          <div className="w-12 h-12 border-4 border-purple-500 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-slate-400">Creating lesson...</p>
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto space-y-6 pb-20 mt-4 custom-scrollbar">
          <div className="bg-gradient-to-r from-purple-900/50 to-indigo-900/50 p-6 rounded-2xl border border-purple-500/30">
            <h1 className="text-2xl font-bold text-white mb-2">{lesson.title}</h1>
            <p className="text-slate-300 leading-relaxed">{lesson.content}</p>
            <button onClick={() => speakText(lesson.content)} className="mt-3 text-purple-300 text-sm flex items-center gap-1 hover:text-white">
              🔊 Read Lesson
            </button>
          </div>

          <div>
            <h3 className="text-lg font-semibold text-white mb-3 flex items-center gap-2">
              <span className="text-purple-400">#</span> Vocabulary
            </h3>
            <div className="space-y-3">
              {lesson.vocabulary.map((v, i) => (
                <div key={i} className="bg-slate-800 p-4 rounded-xl flex justify-between items-center group hover:bg-slate-750 transition-colors">
                  <div>
                    <p className="font-bold text-white">{v.word}</p>
                    <p className="text-sm text-slate-400">{v.definition}</p>
                  </div>
                  <button onClick={() => speakText(v.word)} className="p-2 bg-slate-700 rounded-full text-slate-300 hover:text-white hover:bg-purple-600 transition-all">
                    🔊
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div>
             <h3 className="text-lg font-semibold text-white mb-3">Example Phrases</h3>
             {lesson.examples.map((ex, i) => (
               <div key={i} onClick={() => speakText(ex)} className="p-3 bg-slate-800/50 border-l-4 border-blue-500 mb-2 rounded-r-lg cursor-pointer hover:bg-slate-800">
                 <p className="text-slate-200">{ex}</p>
               </div>
             ))}
          </div>

          <button onClick={loadLesson} className="w-full py-4 bg-purple-600 rounded-xl font-bold text-white hover:bg-purple-500 shadow-lg shadow-purple-900/50">
            Next Lesson
          </button>
        </div>
      )}
    </div>
  );
};

const ChatScreen: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  useEffect(() => {
    // Initialize audio context for avatar
    initAudio();
  }, []);

  const sendMessage = async (text: string) => {
    if (!text.trim() || sending) return;
    
    setInput("");
    setMessages(prev => [...prev, { role: 'user', content: text }]);
    setSending(true);

    try {
      const response = await GeminiService.chatWithTeacher(messages, text);
      setMessages(prev => [...prev, { role: 'model', content: response }]);
      
      // Auto-speak response using Native AI TTS which triggers the Avatar
      await speakText(response);
    } catch (e) {
      console.error(e);
    } finally {
      setSending(false);
    }
  };

  const toggleRecording = async () => {
    if (isRecording) {
      mediaRecorderRef.current?.stop();
      setIsRecording(false);
    } else {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        mediaRecorderRef.current = new MediaRecorder(stream, { mimeType: 'audio/webm;codecs=opus' });
        chunksRef.current = [];
        
        mediaRecorderRef.current.ondataavailable = e => {
           if(e.data.size > 0) chunksRef.current.push(e.data);
        };

        mediaRecorderRef.current.onstop = async () => {
          setTranscribing(true);
          const blob = new Blob(chunksRef.current, { type: 'audio/webm;codecs=opus' });
          try {
            const base64 = await blobToBase64(blob);
            const transcription = await GeminiService.speechToText(base64);
            // STT: Fill input instead of auto-sending
            if (transcription) {
              setInput(transcription);
            }
          } catch(e) { 
            console.error(e); 
          } finally {
            setTranscribing(false);
          }
          stream.getTracks().forEach(t => t.stop());
        };

        mediaRecorderRef.current.start();
        setIsRecording(true);
      } catch(e) {
        alert("Microphone access required");
      }
    }
  };

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, sending]);

  return (
    <div className="flex flex-col h-full bg-slate-900">
      <div className="p-4 bg-slate-900 border-b border-slate-800">
        <BackButton onClick={onBack} label="Chat Teacher" />
      </div>

      <div className="p-4 bg-slate-900 flex justify-center border-b border-slate-800/50">
        <Avatar />
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 && (
          <div className="flex items-center justify-center h-full text-slate-500 text-center px-6">
            <p>Start chatting! Type a message or use the microphone to speak.</p>
          </div>
        )}
        {messages.map((m, i) => (
          <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
             <div className={`max-w-[80%] p-4 rounded-2xl ${
               m.role === 'user' 
                ? 'bg-blue-600 text-white rounded-br-none' 
                : 'bg-slate-800 text-slate-200 rounded-bl-none'
             }`}>
               <p>{m.content}</p>
               {m.role === 'model' && (
                 <button onClick={() => speakText(m.content)} className="mt-2 text-blue-300 text-xs flex items-center gap-1 hover:text-white">
                    🔊 Repeat
                 </button>
               )}
             </div>
          </div>
        ))}
        {(sending || transcribing) && (
          <div className="flex justify-start">
            <div className="bg-slate-800 p-4 rounded-2xl rounded-bl-none">
              <div className="flex space-x-2 items-center">
                 {transcribing ? (
                   <span className="text-xs text-slate-400">Transcribing audio...</span>
                 ) : (
                   <>
                    <div className="w-2 h-2 bg-slate-500 rounded-full animate-bounce"></div>
                    <div className="w-2 h-2 bg-slate-500 rounded-full animate-bounce delay-100"></div>
                    <div className="w-2 h-2 bg-slate-500 rounded-full animate-bounce delay-200"></div>
                   </>
                 )}
              </div>
            </div>
          </div>
        )}
        <div ref={bottomRef}></div>
      </div>

      <div className="p-4 bg-slate-900 border-t border-slate-800">
        <div className="flex gap-2">
          {/* Mic Button */}
          <button 
            onClick={toggleRecording}
            className={`w-12 h-12 rounded-full flex items-center justify-center transition-all duration-200 ${isRecording ? 'bg-red-500 animate-pulse scale-110' : 'bg-slate-700 hover:bg-slate-600'}`}
          >
             <svg className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
               {isRecording ? (
                 <rect x="9" y="9" width="6" height="6" fill="white" />
               ) : (
                 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
               )}
             </svg>
          </button>

          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && sendMessage(input)}
            placeholder={isRecording ? "Listening..." : "Type or speak..."}
            className="flex-1 bg-slate-800 border-none rounded-full px-6 py-3 text-white focus:ring-2 focus:ring-blue-500 outline-none placeholder-slate-500"
            disabled={isRecording || transcribing}
          />
          <button 
            onClick={() => sendMessage(input)}
            disabled={!input.trim() || sending || transcribing}
            className="w-12 h-12 bg-blue-600 rounded-full flex items-center justify-center hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-lg shadow-blue-900/50"
          >
            <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
};

const VocabScreen: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const [card, setCard] = useState<VocabCard | null>(null);
  const [flipped, setFlipped] = useState(false);
  const [loading, setLoading] = useState(false);

  const nextCard = useCallback(async () => {
    setLoading(true);
    setFlipped(false);
    try {
      const data = await GeminiService.getRamdomWord();
      setCard(data);
    } catch (e) { console.error(e) } 
    finally { setLoading(false); }
  }, []);

  useEffect(() => {
    nextCard();
  }, [nextCard]);

  return (
    <div className="flex flex-col h-full p-6">
      <BackButton onClick={onBack} label="Vocabulary" />

      <div className="flex-1 flex flex-col items-center justify-center perspective-1000">
        {loading || !card ? (
           <div className="animate-pulse text-slate-500">Fetching new word...</div>
        ) : (
          <div 
            onClick={() => setFlipped(!flipped)}
            className="relative w-full max-w-sm h-96 cursor-pointer group perspective"
          >
            <div className={`relative preserve-3d w-full h-full duration-500 transition-all ${flipped ? 'rotate-y-180' : ''}`} style={{ transformStyle: 'preserve-3d', transform: flipped ? 'rotateY(180deg)' : 'rotateY(0deg)' }}>
              
              {/* Front */}
              <div className="absolute backface-hidden w-full h-full bg-gradient-to-br from-orange-500 to-amber-600 rounded-3xl shadow-2xl flex flex-col items-center justify-center p-8 border border-white/10" style={{ backfaceVisibility: 'hidden' }}>
                <span className="text-white/70 text-sm uppercase tracking-widest mb-4">Word</span>
                <h2 className="text-5xl font-bold text-white mb-8 text-center">{card.word}</h2>
                <p className="text-white/60 text-sm">Tap to flip</p>
              </div>

              {/* Back */}
              <div className="absolute backface-hidden w-full h-full bg-slate-800 rounded-3xl shadow-2xl flex flex-col items-center justify-center p-8 border border-slate-700" style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)' }}>
                <h3 className="text-2xl font-bold text-white mb-2">{card.word}</h3>
                <p className="text-slate-400 text-center mb-6 italic">"{card.definition}"</p>
                <div className="bg-slate-900/50 p-4 rounded-xl w-full">
                  <p className="text-slate-300 text-sm text-center">"{card.example}"</p>
                </div>
                <div className="flex gap-4 mt-8">
                  <button onClick={(e) => { e.stopPropagation(); speakText(card.word); }} className="p-3 bg-slate-700 rounded-full hover:bg-slate-600">
                    🔊
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      <button 
        onClick={nextCard}
        disabled={loading}
        className="w-full py-4 bg-slate-800 text-white font-bold rounded-xl border border-slate-700 hover:bg-slate-700 transition-colors"
      >
        Next Word
      </button>
    </div>
  );
};

// UI Helpers
const BackButton = ({ onClick, label }: { onClick: () => void, label: string }) => (
  <button 
    onClick={onClick}
    className="flex items-center gap-2 text-slate-400 hover:text-white transition-colors mb-2"
  >
    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
    </svg>
    <span className="font-medium text-lg">{label}</span>
  </button>
);

// Main App Container
export default function App() {
  const [currentScreen, setCurrentScreen] = useState<Screen>(Screen.HOME);

  // Check for API Key on mount
  useEffect(() => {
    if (!process.env.API_KEY) {
      console.error("WARNING: GEMINI API KEY IS MISSING. App will not function correctly.");
    }
  }, []);

  const renderScreen = () => {
    switch (currentScreen) {
      case Screen.PRACTICE:
        return <PracticeScreen onBack={() => setCurrentScreen(Screen.HOME)} />;
      case Screen.LESSON:
        return <LessonScreen onBack={() => setCurrentScreen(Screen.HOME)} />;
      case Screen.CHAT:
        return <ChatScreen onBack={() => setCurrentScreen(Screen.HOME)} />;
      case Screen.VOCAB:
        return <VocabScreen onBack={() => setCurrentScreen(Screen.HOME)} />;
      default:
        return <HomeScreen setScreen={setCurrentScreen} />;
    }
  };

  return (
    <div className="w-full h-screen bg-black flex justify-center items-center">
      {/* Mobile Frame Simulator */}
      <div className="w-full h-full sm:w-[400px] sm:h-[800px] bg-slate-900 sm:rounded-[40px] shadow-2xl overflow-hidden relative border border-slate-800">
        {renderScreen()}
      </div>
    </div>
  );
}