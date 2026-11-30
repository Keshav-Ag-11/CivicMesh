import React, { useEffect, useRef, useState } from 'react';

export default function BrowserStatusSpeech({ update }) {
  const [voice, setVoice] = useState(null);
  const [speaking, setSpeaking] = useState(false);
  const [failed, setFailed] = useState(false);
  const active = useRef(null);

  useEffect(() => {
    const speech = window.speechSynthesis;
    if (!speech || !window.SpeechSynthesisUtterance) return;

    const locale = update.language.toLowerCase();
    const language = locale.split('-')[0];
    function selectVoice() {
      const localVoices = speech.getVoices().filter(voice => voice.localService);
      const match = localVoices.find(voice => voice.lang.toLowerCase() === locale)
        ?? localVoices.find(voice => voice.lang.toLowerCase().split('-')[0] === language);
      setVoice(match ?? null);
    }

    speech.addEventListener('voiceschanged', selectVoice);
    selectVoice();
    return () => {
      speech.removeEventListener('voiceschanged', selectVoice);
      if (!active.current) return;
      active.current = null;
      speech.cancel();
    };
  }, [update.language]);

  function play() {
    if (active.current) return;

    const utterance = new window.SpeechSynthesisUtterance(update.text);
    utterance.voice = voice;
    utterance.lang = voice.lang;
    function finish(failed) {
      if (active.current !== utterance) return;
      active.current = null;
      setSpeaking(false);
      setFailed(failed);
    }

    utterance.onend = () => finish(false);
    utterance.onerror = () => finish(true);
    active.current = utterance;
    setFailed(false);
    setSpeaking(true);
    try {
      window.speechSynthesis.speak(utterance);
    } catch {
      finish(true);
    }
  }

  return <>
    <button type="button" disabled={!voice || speaking} onClick={play}>
      {speaking ? update.speaking : update.listen}
    </button>
    {(!voice || failed) && <p role="status">{update.unavailable}</p>}
  </>;
}
