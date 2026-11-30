import React, {useEffect, useRef, useState} from 'react';

function watchForPause(stream, stop) {
 const Context = window.AudioContext || window.webkitAudioContext;
 if (!Context) return;
 let context;
 try {
  context = new Context();
  const analyser = context.createAnalyser();
  context.createMediaStreamSource(stream).connect(analyser);
  const samples = new Float32Array(analyser.fftSize);
  const started = performance.now();
  let lastSound;
  void context.resume().catch(() => {});
  const interval = setInterval(() => {
   if (context.state !== 'running') return;
   analyser.getFloatTimeDomainData(samples);
   const level = Math.sqrt(samples.reduce((sum, value) => sum + value * value, 0) / samples.length);
   const now = performance.now();
   if (level > 0.02) lastSound = now;
   if (lastSound === undefined ? now - started > 8000 : now - lastSound > 1400) stop();
  }, 80);
  return () => {
   clearInterval(interval);
   void context.close().catch(() => {});
  };
 } catch {
  if (context) void context.close().catch(() => {});
 }
}

export default function ReportVoice({speech, language, languageHint, onTranscript, stopPlayback, listenKey}) {
 const active = useRef(null);
 const lastAutomaticTurn = useRef(0);
 const [state, setState] = useState('Idle');
 const [error, setError] = useState('');
 const [replay, setReplay] = useState(null);
 const browserRecognizer = window.SpeechRecognition || window.webkitSpeechRecognition;
 const provider = speech === true && !!(navigator.mediaDevices?.getUserMedia && window.MediaRecorder);
 const available = provider || !!browserRecognizer;
 const guided = listenKey !== undefined;

 function finish(session) {
  if (active.current !== session) return;
  active.current = null;
  clearTimeout(session.timer);
  session.stopWatching?.();
  session.stopWatching = null;
  session.stream?.getTracks().forEach(track => track.stop());
  setState('Idle');
 }

 function fail(session, message) {
  if (active.current !== session) return;
  setError(message);
  finish(session);
 }

 function dispose(session) {
  clearTimeout(session?.timer);
  if (session?.stopWatching) {
   session.stopWatching();
   session.stopWatching = null;
  }
  session?.controller.abort();
  try {
   session?.recognition?.abort();
   if (session?.recorder?.state === 'recording') session.recorder.stop();
  } catch {
   // The browser may have stopped recording already.
  } finally {
   session?.stream?.getTracks().forEach(track => track.stop());
  }
 }

 useEffect(() => () => {
  const session = active.current;
  active.current = null;
  dispose(session);
 }, []);

 useEffect(() => () => {
  if (replay) URL.revokeObjectURL(replay);
 }, [replay]);

 useEffect(() => {
  if (!listenKey || listenKey === lastAutomaticTurn.current || speech === undefined) return;
  lastAutomaticTurn.current = listenKey;
  void start();
 }, [listenKey, speech]);

 async function start() {
  if (active.current || !available) return;
  stopPlayback();
  const session = {controller: new AbortController()};
  active.current = session;
  setError('');
  setReplay(null);
  setState('Starting');
  try {
   if (!provider) {
    const recognition = new browserRecognizer();
    session.recognition = recognition;
    recognition.lang = language;
    recognition.onstart = () => {
     if (active.current === session) setState('Listening');
    };
    recognition.onresult = event => {
     if (active.current !== session) return;
     const text = event.results[event.resultIndex]?.[0]?.transcript?.trim();
     if (text) {
      finish(session);
      onTranscript(text, language);
     }
    };
    recognition.onerror = () => fail(session, 'Browser speech failed. Try again or type your report.');
    recognition.onend = () => fail(session, 'No speech recognised. Try again or type your report.');
    recognition.start();
    if (active.current === session) {
     session.timer = setTimeout(() => {
      try {
       recognition.stop();
      } catch {
       fail(session, 'No speech recognised. Try again or type your report.');
      }
     }, 29000);
    }
    return;
   }

   const stream = await navigator.mediaDevices.getUserMedia({audio: true});
   if (active.current !== session) {
    stream.getTracks().forEach(track => track.stop());
    return;
   }
   session.stream = stream;
   const recorder = new MediaRecorder(stream);
   session.recorder = recorder;
   const chunks = [];
   recorder.ondataavailable = event => {
    if (event.data.size) chunks.push(event.data);
   };
   recorder.onerror = () => {
    fail(session, 'Recording failed. Try again or type your report.');
    dispose(session);
   };
   recorder.onstop = async () => {
    clearTimeout(session.timer);
    session.stopWatching?.();
    session.stopWatching = null;
    stream.getTracks().forEach(track => track.stop());
    if (active.current !== session) return;
    setState('Processing');
    try {
     if (!chunks.length) throw Error('No audio recorded. Try again or type your report.');
     const form = new FormData();
     const recording = new Blob(chunks, {type: recorder.mimeType});
     if (!guided) setReplay(URL.createObjectURL(recording));
     form.append('audio', recording, 'recording');
     if (languageHint) form.append('language', languageHint);
     const response = await fetch('/api/speech/transcribe', {method: 'POST', body: form, signal: session.controller.signal});
     const result = await response.json();
     if (!response.ok || !result.transcript?.trim()) throw Error(result.error || 'No speech recognised. Try again or type your report.');
     if (active.current !== session) return;
     finish(session);
     onTranscript(result.transcript.trim(), result.language_code);
    } catch (err) {
     fail(session, err.message);
    }
   };
   recorder.start();
   setState('Listening');
   if (guided) {
    session.stopWatching = watchForPause(stream, () => {
     if (recorder.state === 'recording') recorder.stop();
    });
   }
   session.timer = setTimeout(() => {
    if (recorder.state === 'recording') recorder.stop();
   }, 29000);
  } catch {
   fail(session, 'Microphone unavailable. Check permissions or type your report.');
   dispose(session);
  }
 }

 return <>
  <p>{speech === undefined ? 'Checking voice availability…' : provider ? 'Sarvam speech' : available ? 'Browser speech · select your language first. Your browser may process audio online.' : 'Voice input is unavailable in this browser. Use the form to continue.'}</p>
  <div className="actions">
   <button onClick={start} disabled={!available || speech === undefined || state !== 'Idle'}>{guided ? '🎙 Answer by voice' : '🎙 Start recording'}</button>
   <button disabled={state !== 'Listening'} onClick={() => {
    const session = active.current;
    if (session?.recorder?.state === 'recording') session.recorder.stop();
    session?.recognition?.stop();
   }}>Stop</button>
   <button disabled={state === 'Idle'} onClick={() => {
    const session = active.current;
    if (!session) return;
    finish(session);
    dispose(session);
   }}>Cancel audio</button>
   <span aria-live="polite">{state}</span>
  </div>
  {state === 'Idle' && replay && <audio controls src={replay} aria-label="Replay recording"/>}
  {error && <p role="alert">{error}</p>}
 </>;
}
