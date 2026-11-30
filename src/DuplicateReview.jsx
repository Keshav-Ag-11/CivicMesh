import React from 'react';

const copy = {
 'en-IN': {
  check: 'Confirm summary & check nearby issues',
  heading: 'Could this be the same issue?',
  reason: 'These open reports are nearby and in the same category. Link yours to follow the shared incident through your own private tracking link.',
  atLocation: 'At your selected location',
  distance: (value) => `About ${value} from your selected location`,
  link: 'Link my report',
  separate: 'Report separately',
  review: 'I’m not sure, send for review',
  noMatches: 'No matching open reports nearby.',
  submit: 'Submit report',
 },
 'kn-IN': {
  check: 'ಸಾರಾಂಶವನ್ನು ದೃಢೀಕರಿಸಿ, ಹತ್ತಿರದ ದೂರುಗಳನ್ನು ಪರಿಶೀಲಿಸಿ',
  heading: 'ಇದು ಅದೇ ಸಮಸ್ಯೆಯಾಗಿರಬಹುದೇ?',
  reason: 'ನೀವು ಆಯ್ದ ಸ್ಥಳದ ಹತ್ತಿರ ಇದೇ ವರ್ಗದ ದೂರುಗಳು ಬಾಕಿ ಇವೆ. ನಿಮ್ಮ ದೂರನ್ನು ಜೋಡಿಸಿದರೆ, ನಿಮ್ಮದೇ ಖಾಸಗಿ ಲಿಂಕ್ ಮೂಲಕ ಆ ಘಟನೆಯ ಪ್ರಗತಿಯನ್ನು ನೋಡಬಹುದು.',
  atLocation: 'ನೀವು ಆಯ್ದ ಸ್ಥಳದಲ್ಲೇ',
  distance: (value) => `ನೀವು ಆಯ್ದ ಸ್ಥಳದಿಂದ ಸುಮಾರು ${value} ದೂರದಲ್ಲಿ`,
  link: 'ನನ್ನ ದೂರನ್ನು ಜೋಡಿಸಿ',
  separate: 'ಪ್ರತ್ಯೇಕವಾಗಿ ದೂರು ಸಲ್ಲಿಸಿ',
  review: 'ಖಚಿತವಿಲ್ಲ, ಪರಿಶೀಲನೆಗೆ ಕಳುಹಿಸಿ',
  noMatches: 'ಹತ್ತಿರದಲ್ಲಿ ಹೊಂದಿಕೆಯಾಗುವ ಬಾಕಿ ದೂರು ಸಿಗಲಿಲ್ಲ.',
  submit: 'ದೂರು ಸಲ್ಲಿಸಿ',
 },
 'hi-IN': {
  check: 'सारांश की पुष्टि करें और पास की शिकायतें देखें',
  heading: 'क्या यह वही समस्या हो सकती है?',
  reason: 'आपके चुने हुए स्थान के पास इसी श्रेणी की शिकायतें अभी खुली हैं। अपनी शिकायत जोड़कर आप अपने निजी ट्रैकिंग लिंक से उसी समस्या की प्रगति देख सकते हैं।',
  atLocation: 'आपके चुने हुए स्थान पर',
  distance: (value) => `आपके चुने हुए स्थान से लगभग ${value} दूर`,
  link: 'मेरी शिकायत जोड़ें',
  separate: 'अलग शिकायत दर्ज करें',
  review: 'पक्का नहीं, समीक्षा के लिए भेजें',
  noMatches: 'पास में कोई मिलती-जुलती खुली शिकायत नहीं मिली।',
  submit: 'शिकायत दर्ज करें',
 },
};

export default function DuplicateReview({candidates, language, onCheck, onChoose}) {
 const text = copy[language] ?? copy['en-IN'];
 if (candidates === null) {
  return <button className="primary" onClick={onCheck}>{text.check}</button>;
 }

 if (candidates.length === 0) {
  return <div className="duplicate">
   <p role="status">{text.noMatches}</p>
   <button className="primary" onClick={() => onChoose('no')}>{text.submit}</button>
  </div>;
 }

 const metres = new Intl.NumberFormat(language, {style: 'unit', unit: 'meter', maximumFractionDigits: 0});

 return <section className="duplicate" aria-labelledby="duplicate-review-heading">
  <h2 id="duplicate-review-heading">{text.heading}</h2>
  <p>{text.reason}</p>
  {candidates.map(candidate => {
   const distance = Math.round(candidate.distance);
   return <article key={candidate.id}>
    <b>{candidate.description}</b>
    <p>{candidate.location} · {distance === 0 ? text.atLocation : text.distance(metres.format(distance))}</p>
    <button className="primary" onClick={() => onChoose('yes', candidate.id)}>{text.link}</button>
   </article>;
  })}
  <div className="actions">
   <button onClick={() => onChoose('no')}>{text.separate}</button>
   <button onClick={() => onChoose('unsure')}>{text.review}</button>
  </div>
 </section>;
}
