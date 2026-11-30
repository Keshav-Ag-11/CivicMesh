import React, { useEffect, useRef, useState } from 'react';
import ReportVoice from './ReportVoice.jsx';
import { voiceCommand, voiceCopy } from './voiceGuide.js';

export default function GuidedReport({ api, config, draft, setDraft, language, playback, onSubmit, onForm }) {
  const copy = voiceCopy[language];
  const [stage, setStage] = useState('issue');
  const [edit, setEdit] = useState(false);
  const [turn, setTurn] = useState(1);
  const [heard, setHeard] = useState('');
  const [matches, setMatches] = useState([]);
  const [retry, setRetry] = useState(false);
  const [working, setWorking] = useState(false);
  const [prompting, setPrompting] = useState(true);
  const [automatic, setAutomatic] = useState(false);
  const [audioProblem, setAudioProblem] = useState(false);
  const [error, setError] = useState('');
  const mounted = useRef(false);
  const { speak, stop } = playback;
  const places = config.locations.map(place => place.name);

  let question = copy[stage];
  if (stage === 'location') question = copy.location(places.join(', '));
  if (stage === 'access' && draft.hazard) question = copy.emergency + ' ' + copy.access;
  if (stage === 'review') question = copy.review({ ...draft, description: draft.description.slice(0, 250) });
  if (stage === 'duplicate') {
    const suggestions = matches.map(({ description, location }, index) =>
      (index + 1) + '. ' + description.slice(0, 120) + '. ' + location + '.');
    question = copy.duplicate(suggestions.join(' '));
  }

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  useEffect(() => {
    if (config.speech === undefined) return;
    let active = true;
    const message = retry ? copy.retry + ' ' + question : question;
    void speak(message, language, config.speech).then(result => {
      if (!active) return;
      setAudioProblem(result === 'unavailable');
      setAutomatic(result !== 'cancelled');
      setPrompting(false);
    });
    return () => {
      active = false;
      stop();
    };
  }, [config.speech, copy, language, question, retry, speak, stop, turn]);

  function ask(next = stage, repeat = false) {
    setPrompting(true);
    setAudioProblem(false);
    setRetry(repeat);
    setStage(next);
    setTurn(current => current + 1);
  }

  async function advance(text) {
    setHeard(text);
    setError('');
    setWorking(true);
    const command = voiceCommand(text);
    try {
      switch (stage) {
        case 'issue': {
          if (text.length < 4 || text.length > 3000) break;
          const details = await api('/extract', { text });
          if (!mounted.current) return;
          const nextDraft = {
            ...draft, description: text, language,
            days: details.days ?? (edit ? draft.days : ''),
            location: details.location ?? (edit ? draft.location : ''),
            confirmed: false, hazard: null, safetyConfirmed: false, blocked: false,
          };
          setDraft(nextDraft);
          setEdit(false);
          ask(nextDraft.days === '' ? 'duration' : nextDraft.location ? 'hazard' : 'location');
          return;
        }
        case 'duration': {
          const { days } = await api('/extract', { text: text.replace(/[.!?।]+$/u, '') + ' days' });
          if (!mounted.current) return;
          if (days === null) break;
          setDraft({ ...draft, days, confirmed: false });
          ask(edit ? 'review' : draft.location ? 'hazard' : 'location');
          return;
        }
        case 'location': {
          const { location } = await api('/extract', { text });
          if (!mounted.current) return;
          if (!location || !places.includes(location)) break;
          setDraft({ ...draft, location, confirmed: false });
          ask(edit ? 'review' : 'hazard');
          return;
        }
        case 'hazard':
          if (command !== 'yes' && command !== 'no') break;
          setDraft({ ...draft, hazard: command === 'yes', safetyConfirmed: true, confirmed: false });
          ask('access');
          return;
        case 'access':
          if (command !== 'yes' && command !== 'no') break;
          setDraft({ ...draft, blocked: command === 'yes', confirmed: false });
          ask('review');
          return;
        case 'review':
          if (['issue', 'duration', 'location', 'hazard'].includes(command)) {
            setEdit(true);
            ask(command);
            return;
          }
          if (command === 'confirm' || command === 'yes') {
            const confirmedDraft = { ...draft, confirmed: true, language };
            const nearby = await api('/candidates', confirmedDraft);
            if (!mounted.current) return;
            setDraft(confirmedDraft);
            setMatches(nearby);
            ask(nearby.length ? 'duplicate' : 'send');
            return;
          }
          break;
        case 'duplicate': {
          const match = matches[['first', 'second', 'third'].indexOf(command)];
          if (match) {
            await onSubmit(draft, 'yes', match.id);
            return;
          }
          if (command === 'separate' || command === 'unsure') {
            await onSubmit(draft, command === 'separate' ? 'no' : 'unsure');
            return;
          }
          break;
        }
        case 'send':
          if (command === 'send') {
            await onSubmit(draft, 'no');
            return;
          }
          break;
      }
      if (mounted.current) ask(stage, true);
    } catch (failure) {
      if (mounted.current) {
        setAutomatic(false);
        setError(failure.message);
      }
    } finally {
      if (mounted.current) setWorking(false);
    }
  }

  return <section className="panel voice-guide">
    <h1 className="sm">{copy.title}</h1>
    {stage === 'access' && draft.hazard && <p role="alert" className="alert">Call 112 now</p>}
    <p className="voice-question" role="status">{retry ? copy.retry + ' ' : ''}{question}</p>
    {heard && <p className="voice-heard"><strong>{copy.heard}</strong> · {heard}</p>}
    {audioProblem && <p role="status">{copy.audioUnavailable}</p>}
    {error && <p role="alert" className="alert">{error}</p>}
    {!prompting && !working && <ReportVoice
      speech={config.speech}
      language={language}
      languageHint={language}
      stopPlayback={stop}
      listenKey={automatic ? turn : 0}
      onTranscript={advance}
    />}
    <div className="actions">
      <button disabled={working || prompting} onClick={() => ask()}>{copy.repeat}</button>
      <button disabled={working} onClick={onForm}>{copy.form}</button>
    </div>
  </section>;
}
