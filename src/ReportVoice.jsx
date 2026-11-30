import React, {useEffect, useRef, useState} from 'react';

export default function ReportVoice({speech, language, languageHint, onTranscript, stopPlayback}) {
 const active = useRef(null);
 const [state, setState] = useState('Idle');
 const [error, setError] = useState('');
 const [replay, setReplay] = useState(null);
 const browserRecognizer = window.SpeechRecognition || window.webkitSpeechRecognition;
 const available = speech === true ? !!(navigator.mediaDevices?.getUserMedia && window.MediaRecorder) : !!browserRecognizer;

 function finish(session) {
  if (active.current !== session) return;
  active.current = null;
  clearTimeout(session.timer);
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

 async function start() {
  if (active.current || !available) return;
  stopPlayback();
  const session = {controller: new AbortController()};
  active.current = session;
  setError('');
  setReplay(null);
  setState('Starting');
  try {
   if (!speech) {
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
      onTranscript(text, language);
      finish(session);
     }
    };
    recognition.onerror = () => fail(session, 'Browser speech failed. Try again or type your report.');
    recognition.onend = () => fail(session, 'No speech recognised. Try again or type your report.');
    recognition.start();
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
    stream.getTracks().forEach(track => track.stop());
    if (active.current !== session) return;
    setState('Processing');
    try {
     if (!chunks.length) throw Error('No audio recorded. Try again or type your report.');
     const form = new FormData();
     const recording = new Blob(chunks, {type: recorder.mimeType});
     setReplay(URL.createObjectURL(recording));
     form.append('audio', recording, 'recording');
     if (languageHint) form.append('language', languageHint);
     const response = await fetch('/api/speech/transcribe', {method: 'POST', body: form, signal: session.controller.signal});
     const result = await response.json();
     if (!response.ok || !result.transcript?.trim()) throw Error(result.error || 'No speech recognised. Try again or type your report.');
     if (active.current === session) onTranscript(result.transcript.trim(), result.language_code);
     finish(session);
    } catch (err) {
     fail(session, err.message);
    }
   };
   recorder.start();
   setState('Listening');
   session.timer = setTimeout(() => {
    if (recorder.state === 'recording') recorder.stop();
   }, 29000);
  } catch {
   fail(session, 'Microphone unavailable. Check permissions or type your report.');
   dispose(session);
  }
 }

 return <>
  <p>{speech === undefined ? 'Checking voice availability…' : speech ? 'Sarvam speech' : available ? 'Browser speech · select your language first. Your browser may process audio online.' : 'Voice input is unavailable in this browser. Type your report below.'}</p>
  <div className="actions">
   <button onClick={start} disabled={!available || speech === undefined || state !== 'Idle'}>🎙 Start recording</button>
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
