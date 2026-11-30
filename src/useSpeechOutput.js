import { useCallback, useEffect, useRef, useState } from 'react';

function localVoice(synthesis, language) {
  const locale = language.toLowerCase();
  const base = locale.split('-')[0];
  const voices = synthesis.getVoices().filter(voice => voice.localService);
  return voices.find(voice => voice.lang.toLowerCase() === locale)
    ?? voices.find(voice => voice.lang.toLowerCase().split('-')[0] === base);
}

export function useSpeechOutput(request) {
  const current = useRef(null);
  const [speaking, setSpeaking] = useState(false);

  const stop = useCallback(() => current.current?.('cancelled'), []);

  useEffect(() => {
    window.speechSynthesis?.getVoices();
    return () => current.current?.('cancelled', false);
  }, []);

  const speak = useCallback((text, language, provider) => {
    stop();
    setSpeaking(true);
    return new Promise(resolve => {
      const controller = new AbortController();
      let release = () => {};
      let providerFailed = false;
      const timeout = setTimeout(() => finish('unavailable'), 60000);

      function finish(result, update = true) {
        if (current.current !== finish) return;
        current.current = null;
        clearTimeout(timeout);
        controller.abort();
        release();
        if (update) setSpeaking(false);
        resolve(result);
      }

      function playLocally() {
        const synthesis = window.speechSynthesis;
        if (!synthesis || !window.SpeechSynthesisUtterance) {
          finish('unavailable');
          return;
        }

        function play(voice) {
          if (current.current !== finish) return;
          const utterance = new window.SpeechSynthesisUtterance(text);
          utterance.lang = voice.lang;
          utterance.voice = voice;
          utterance.onend = () => {
            release = () => {};
            finish('played');
          };
          utterance.onerror = () => finish('unavailable');
          release = () => synthesis.cancel();
          try {
            synthesis.speak(utterance);
          } catch {
            finish('unavailable');
          }
        }

        const voice = localVoice(synthesis, language);
        if (voice) {
          play(voice);
          return;
        }

        const wait = setTimeout(() => finish('unavailable'), 600);
        function ready() {
          const available = localVoice(synthesis, language);
          if (!available) return;
          release();
          play(available);
        }
        release = () => {
          clearTimeout(wait);
          synthesis.removeEventListener('voiceschanged', ready);
        };
        synthesis.addEventListener('voiceschanged', ready);
      }

      async function playProvider() {
        try {
          const response = await request('/speech/speak', { text, language }, 'POST', controller.signal);
          if (current.current !== finish) return;
          if (!response.audios?.[0]) throw Error('No speech audio');
          const audio = new Audio('data:audio/wav;base64,' + response.audios[0]);
          release = () => audio.pause();
          audio.onended = () => finish('played');
          audio.onerror = fallback;
          await audio.play();
        } catch {
          fallback();
        }
      }

      function fallback() {
        if (current.current !== finish || providerFailed) return;
        providerFailed = true;
        release();
        release = () => {};
        playLocally();
      }

      current.current = finish;
      if (provider) void playProvider();
      else playLocally();
    });
  }, [request, stop]);

  return { speak, stop, speaking };
}
