import React, { useState, useEffect, useRef, useCallback } from 'react';
// FIX: The 'LiveSession' type is not exported from the '@google/genai' package. It has been removed.
import { GoogleGenAI, LiveServerMessage, Modality } from '@google/genai';
import type { ConversationTurn, LanguageOption, SessionStatus } from './types';
import { decode, encode, decodeAudioData, createBlob } from './utils/audio';
import { LANGUAGE_OPTIONS } from './constants';
import LanguageSelector from './components/LanguageSelector';
import ConversationDisplay from './components/ConversationDisplay';
import Controls from './components/Controls';
import ApiKeySelector from './components/ApiKeySelector';

// Audio contexts must be created in a user-initiated event like a click
let outputAudioContext: AudioContext | null = null;
let inputAudioContext: AudioContext | null = null;

const App: React.FC = () => {
  const [apiKeySelected, setApiKeySelected] = useState(false);
  // FIX: The type for session and sessionPromiseRef is set to 'any' because 'LiveSession' is not an exported member.
  const [session, setSession] = useState<any | null>(null);
  const sessionPromiseRef = useRef<Promise<any> | null>(null);
  const [status, setStatus] = useState<SessionStatus>('disconnected');
  const [conversation, setConversation] = useState<ConversationTurn[]>([]);
  const [targetLanguage, setTargetLanguage] = useState<LanguageOption>(LANGUAGE_OPTIONS[0]);

  const streamRef = useRef<MediaStream | null>(null);
  const scriptProcessorRef = useRef<ScriptProcessorNode | null>(null);
  
  // Transcription state
  const currentInputTranscriptionRef = useRef('');
  const currentOutputTranscriptionRef = useRef('');
  
  // Audio playback state
  const audioQueueRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const nextAudioStartTimeRef = useRef(0);

  useEffect(() => {
    const checkApiKey = async () => {
      try {
        if (window.aistudio && typeof window.aistudio.hasSelectedApiKey === 'function') {
           const hasKey = await window.aistudio.hasSelectedApiKey();
           setApiKeySelected(hasKey);
        }
      } catch (e) {
        console.error("Error checking for API key:", e);
        setApiKeySelected(false);
      }
    };
    checkApiKey();
  }, []);

  const handleSelectApiKey = async () => {
    try {
      if (window.aistudio && typeof window.aistudio.openSelectKey === 'function') {
        await window.aistudio.openSelectKey();
        // Assume key selection is successful to avoid race conditions
        setApiKeySelected(true);
      }
    } catch(e) {
      console.error("Error opening API key selection:", e);
    }
  };

  const cleanupAudio = useCallback(() => {
    if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
        streamRef.current = null;
    }
    if (scriptProcessorRef.current) {
        scriptProcessorRef.current.disconnect();
        scriptProcessorRef.current = null;
    }
    if (inputAudioContext && inputAudioContext.state !== 'closed') {
        inputAudioContext.close();
        inputAudioContext = null;
    }
    // Don't close output context to allow final audio to play out
  }, []);

  const stopConversation = useCallback(async () => {
    setStatus('disconnected');
    if (session) {
      session.close();
      setSession(null);
    }
    sessionPromiseRef.current = null;
    cleanupAudio();
  }, [session, cleanupAudio]);

  const startConversation = useCallback(async () => {
    // Initialize audio contexts on user interaction
    if (!outputAudioContext || outputAudioContext.state === 'closed') {
      // FIX: Cast 'window' to 'any' to access 'webkitAudioContext' for older browser compatibility, preventing a TypeScript error.
      outputAudioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
    }
    if (!inputAudioContext || inputAudioContext.state === 'closed') {
        // FIX: Cast 'window' to 'any' to access 'webkitAudioContext' for older browser compatibility, preventing a TypeScript error.
        inputAudioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
    }

    setConversation([]);
    currentInputTranscriptionRef.current = '';
    currentOutputTranscriptionRef.current = '';
    setStatus('connecting');

    try {
      // Create a new instance right before the call
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const mediaStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = mediaStream;

      sessionPromiseRef.current = ai.live.connect({
        model: 'gemini-2.5-flash-native-audio-preview-09-2025',
        config: {
          responseModalities: [Modality.AUDIO],
          inputAudioTranscription: {},
          outputAudioTranscription: {},
          systemInstruction: `You are a friendly and patient language tutor. The user wants to practice speaking ${targetLanguage.name}. Respond in ${targetLanguage.name} and keep your responses concise to encourage a back-and-forth conversation. If the user makes a mistake, gently correct them.`,
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Zephyr' } },
          },
        },
        callbacks: {
          onopen: () => {
            setStatus('listening');
            const source = inputAudioContext!.createMediaStreamSource(mediaStream);
            const scriptProcessor = inputAudioContext!.createScriptProcessor(4096, 1, 1);
            scriptProcessorRef.current = scriptProcessor;

            scriptProcessor.onaudioprocess = (audioProcessingEvent) => {
              const inputData = audioProcessingEvent.inputBuffer.getChannelData(0);
              const pcmBlob = createBlob(inputData);
              if (sessionPromiseRef.current) {
                sessionPromiseRef.current.then((session) => {
                  session.sendRealtimeInput({ media: pcmBlob });
                });
              }
            };
            source.connect(scriptProcessor);
            scriptProcessor.connect(inputAudioContext!.destination);
          },
          onmessage: async (message: LiveServerMessage) => {
            // Handle transcriptions
            if (message.serverContent?.inputTranscription) {
              const text = message.serverContent.inputTranscription.text;
              currentInputTranscriptionRef.current += text;
            }
            if (message.serverContent?.outputTranscription) {
              const text = message.serverContent.outputTranscription.text;
              currentOutputTranscriptionRef.current += text;
            }

            if (message.serverContent?.turnComplete) {
              const fullInput = currentInputTranscriptionRef.current.trim();
              const fullOutput = currentOutputTranscriptionRef.current.trim();
              
              setConversation(prev => {
                  let newConversation = [...prev];
                  if(fullInput) newConversation.push({ speaker: 'user', text: fullInput });
                  if(fullOutput) newConversation.push({ speaker: 'model', text: fullOutput });
                  return newConversation;
              });

              currentInputTranscriptionRef.current = '';
              currentOutputTranscriptionRef.current = '';
            }

            // Handle audio playback
            const audioData = message.serverContent?.modelTurn?.parts[0]?.inlineData.data;
            if (audioData && outputAudioContext) {
                setStatus('speaking');
                const decodedBytes = decode(audioData);
                const audioBuffer = await decodeAudioData(decodedBytes, outputAudioContext, 24000, 1);
                
                const currentTime = outputAudioContext.currentTime;
                nextAudioStartTimeRef.current = Math.max(nextAudioStartTimeRef.current, currentTime);

                const source = outputAudioContext.createBufferSource();
                source.buffer = audioBuffer;
                source.connect(outputAudioContext.destination);
                source.start(nextAudioStartTimeRef.current);
                
                nextAudioStartTimeRef.current += audioBuffer.duration;
                audioQueueRef.current.add(source);
                source.onended = () => {
                    audioQueueRef.current.delete(source);
                    if(audioQueueRef.current.size === 0) {
                        setStatus('listening');
                    }
                };
            }

            const interrupted = message.serverContent?.interrupted;
            if (interrupted) {
                for (const source of audioQueueRef.current.values()) {
                    source.stop();
                }
                audioQueueRef.current.clear();
                nextAudioStartTimeRef.current = 0;
            }

          },
          onclose: () => {
            setStatus('disconnected');
            cleanupAudio();
          },
          // FIX: The onerror callback expects an 'ErrorEvent', not an 'Error'. The parameter type has been corrected.
          onerror: (e: ErrorEvent) => {
            console.error("Session error:", e);
            setStatus('error');
            setConversation(prev => [...prev, {speaker: 'system', text: `An error occurred: ${e.message}`}]);
            if (e.message.includes('Requested entity was not found.')) {
              setApiKeySelected(false);
            }
            stopConversation();
          },
        }
      });
      const resolvedSession = await sessionPromiseRef.current;
      setSession(resolvedSession);
    } catch (error) {
      console.error("Failed to start conversation:", error);
      setStatus('error');
      setConversation(prev => [...prev, {speaker: 'system', text: `Failed to start session. Please check permissions and try again.`}]);
      cleanupAudio();
    }
  }, [targetLanguage, stopConversation, cleanupAudio]);

  if (!apiKeySelected) {
    return <ApiKeySelector onSelectApiKey={handleSelectApiKey} />;
  }

  return (
    <div className="flex flex-col h-screen font-sans">
      <header className="p-4 border-b border-slate-700 bg-slate-800/50 backdrop-blur-sm">
        <h1 className="text-2xl font-bold text-center text-cyan-400">LinguaConnect AI</h1>
        <p className="text-center text-slate-400">Your AI Partner for Language Practice</p>
      </header>
      
      <main className="flex-1 flex flex-col p-4 md:p-6 overflow-hidden">
        <div className="mb-4">
          <LanguageSelector
            selectedLanguage={targetLanguage}
            onLanguageChange={setTargetLanguage}
            disabled={status !== 'disconnected'}
          />
        </div>
        <ConversationDisplay conversation={conversation} />
      </main>

      <footer className="p-4 border-t border-slate-700 bg-slate-900/80 backdrop-blur-sm">
        <Controls 
          status={status} 
          onStart={startConversation} 
          onStop={stopConversation} 
        />
      </footer>
    </div>
  );
};

export default App;