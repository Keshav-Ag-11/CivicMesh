export const voiceCopy = {
  'en-IN': {
    start: 'Start voice report', title: 'Report by voice', form: 'Use the form',
    repeat: 'Repeat question', heard: 'Heard', speakReceipt: 'Read receipt aloud',
    audioUnavailable: 'Audio playback is unavailable. Read the question or use the form.',
    retry: 'I did not understand that. Please try again.',
    issue: 'Describe your issue. Include a nearby place and how many days it has lasted.',
    duration: 'How many days has it lasted? Say zero if it started today.',
    location: places => 'Choose a demo location. Say ' + places + '.',
    hazard: 'Is there an immediate safety hazard? Say yes or no.',
    access: 'Is access blocked? Say yes or no.',
    emergency: 'Call one one two now.',
    review: (report) => 'I heard: ' + report.description + '. Location: ' + report.location + '. Duration: ' + report.days + ' days. Immediate danger: ' + (report.hazard ? 'yes' : 'no') + '. Access blocked: ' + (report.blocked ? 'yes' : 'no') + '. Say confirm to check nearby reports. To correct a detail, say change issue, change location, change duration, or change safety.',
    duplicate: items => 'Could this be the same issue? ' + items + ' Say link followed by the matching report’s number. Say separate to file on its own, or unsure to send for review.',
    send: 'No nearby match was found. Say submit to file your report.',
    receipt: reference => 'Your simulated report was filed. Your complaint number is ' + reference + '. Your private tracking link is on the screen.',
  },
  'kn-IN': {
    start: 'ಧ್ವನಿಯಿಂದ ದೂರು ನೀಡಿ', title: 'ಧ್ವನಿಯಿಂದ ದೂರು ನೀಡಿ', form: 'ಫಾರ್ಮ್ ಬಳಸಿ',
    repeat: 'ಪ್ರಶ್ನೆಯನ್ನು ಮತ್ತೆ ಕೇಳಿ', heard: 'ಕೇಳಿಸಿದ್ದು', speakReceipt: 'ರಸೀದಿಯನ್ನು ಓದಿ',
    audioUnavailable: 'ಧ್ವನಿ ಲಭ್ಯವಿಲ್ಲ. ಪ್ರಶ್ನೆಯನ್ನು ಓದಿ ಅಥವಾ ಫಾರ್ಮ್ ಬಳಸಿ.',
    retry: 'ಅದು ಅರ್ಥವಾಗಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಮತ್ತೆ ಹೇಳಿ.',
    issue: 'ನಿಮ್ಮ ಸಮಸ್ಯೆಯನ್ನು ವಿವರಿಸಿ. ಸಮಸ್ಯೆ ಎಲ್ಲಿದೆ ಮತ್ತು ಎಷ್ಟು ದಿನಗಳಿಂದ ಇದೆ ಎಂದು ಹೇಳಿ.',
    duration: 'ಎಷ್ಟು ದಿನಗಳಿಂದ ಸಮಸ್ಯೆ ಇದೆ? ಇಂದೇ ಶುರುವಾಗಿದ್ದರೆ ಸೊನ್ನೆ ಎಂದು ಹೇಳಿ.',
    location: places => 'ಪ್ರದರ್ಶನ ಸ್ಥಳವನ್ನು ಆಯ್ಕೆ ಮಾಡಿ. ' + places + ' ಇವುಗಳಲ್ಲಿ ಒಂದನ್ನು ಹೇಳಿ.',
    hazard: 'ತಕ್ಷಣದ ಅಪಾಯ ಇದೆಯೇ? ಹೌದು ಅಥವಾ ಇಲ್ಲ ಎಂದು ಹೇಳಿ.',
    access: 'ಓಡಾಟಕ್ಕೆ ತಡೆ ಇದೆಯೇ? ಹೌದು ಅಥವಾ ಇಲ್ಲ ಎಂದು ಹೇಳಿ.',
    emergency: 'ಈಗಲೇ ನೂರ ಹನ್ನೆರಡಕ್ಕೆ ಕರೆ ಮಾಡಿ.',
    review: report => 'ನಿಮ್ಮ ದೂರು: ' + report.description + '. ಸ್ಥಳ: ' + report.location + '. ಅವಧಿ: ' + report.days + ' ದಿನ. ತಕ್ಷಣದ ಅಪಾಯ: ' + (report.hazard ? 'ಹೌದು' : 'ಇಲ್ಲ') + '. ಓಡಾಟಕ್ಕೆ ತಡೆ: ' + (report.blocked ? 'ಹೌದು' : 'ಇಲ್ಲ') + '. ಹತ್ತಿರದ ದೂರುಗಳನ್ನು ಪರಿಶೀಲಿಸಲು ದೃಢೀಕರಿಸಿ ಎಂದು ಹೇಳಿ. ತಿದ್ದುಪಡಿಗೆ ಸಮಸ್ಯೆ ಬದಲಿಸಿ, ಸ್ಥಳ ಬದಲಿಸಿ, ಅವಧಿ ಬದಲಿಸಿ ಅಥವಾ ಸುರಕ್ಷತೆ ಬದಲಿಸಿ ಎಂದು ಹೇಳಿ.',
    duplicate: items => 'ಇದು ಅದೇ ಸಮಸ್ಯೆಯೇ? ' + items + ' ಹೊಂದುವ ದೂರಿನ ಸಂಖ್ಯೆ ಹೇಳಿ, ನಂತರ ಜೋಡಿಸಿ ಎಂದು ಹೇಳಿ. ಬೇರೆ ದೂರು ಸಲ್ಲಿಸಲು ಪ್ರತ್ಯೇಕ ಎಂದು ಹೇಳಿ. ಖಚಿತವಿಲ್ಲದಿದ್ದರೆ ಖಚಿತವಿಲ್ಲ ಎಂದು ಹೇಳಿ.',
    send: 'ಹತ್ತಿರದಲ್ಲಿ ಹೊಂದುವ ದೂರು ಸಿಗಲಿಲ್ಲ. ದೂರು ದಾಖಲಿಸಲು ಸಲ್ಲಿಸಿ ಎಂದು ಹೇಳಿ.',
    receipt: reference => 'ನಿಮ್ಮ ಪ್ರಾತ್ಯಕ್ಷಿಕೆ ದೂರು ದಾಖಲಾಗಿದೆ. ದೂರಿನ ಸಂಖ್ಯೆ ' + reference + '. ನಿಮ್ಮ ಖಾಸಗಿ ಟ್ರ್ಯಾಕಿಂಗ್ ಲಿಂಕ್ ಪರದೆಯ ಮೇಲೆ ಇದೆ.',
  },
  'hi-IN': {
    start: 'बोलकर शिकायत करें', title: 'बोलकर शिकायत करें', form: 'फ़ॉर्म इस्तेमाल करें',
    repeat: 'सवाल दोहराएँ', heard: 'सुना गया', speakReceipt: 'रसीद सुनें',
    audioUnavailable: 'आवाज़ उपलब्ध नहीं है। सवाल पढ़ें या फ़ॉर्म इस्तेमाल करें।',
    retry: 'समझ नहीं आया। कृपया फिर से बोलें।',
    issue: 'अपनी समस्या बताइए। जगह का नाम और यह कितने दिनों से है, भी बताइए।',
    duration: 'समस्या कितने दिनों से है? अगर आज शुरू हुई है, तो शून्य कहें।',
    location: places => 'एक डेमो स्थान चुनें। इनमें से एक जगह बोलें: ' + places + '।',
    hazard: 'क्या कोई तत्काल खतरा है? हाँ या नहीं कहें।',
    access: 'क्या आने-जाने का रास्ता बंद है? हाँ या नहीं कहें।',
    emergency: 'अभी एक सौ बारह पर कॉल करें।',
    review: report => 'आपकी शिकायत: ' + report.description + '। जगह: ' + report.location + '। अवधि: ' + report.days + ' दिन। तत्काल खतरा: ' + (report.hazard ? 'हाँ' : 'नहीं') + '। रास्ता बंद: ' + (report.blocked ? 'हाँ' : 'नहीं') + '। पास की शिकायतें देखने के लिए पुष्टि करें बोलें। सुधार के लिए समस्या बदलें, जगह बदलें, अवधि बदलें या सुरक्षा बदलें बोलें।',
    duplicate: items => 'क्या यह वही समस्या है? ' + items + ' मेल खाने वाली शिकायत का नंबर बोलकर जोड़ें कहें। अलग शिकायत के लिए अलग कहें। अगर पक्का नहीं है, तो पक्का नहीं कहें।',
    send: 'पास में कोई मिलती शिकायत नहीं मिली। शिकायत दर्ज करने के लिए दर्ज करें बोलें।',
    receipt: reference => 'आपकी डेमो शिकायत दर्ज हो गई है। शिकायत नंबर ' + reference + ' है। आपका निजी ट्रैकिंग लिंक स्क्रीन पर है।',
  },
};

const replies = [
  ['yes', ['yes', 'yes please', 'correct', 'ಹೌದು', 'ಸರಿ', 'haudu', 'howdu', 'हाँ', 'हां', 'सही', 'haan']],
  ['no', ['no', 'no thanks', 'ಇಲ್ಲ', 'illa', 'नहीं', 'नही', 'nahi']],
  ['confirm', ['confirm', 'confirm report', 'ದೃಢೀಕರಿಸಿ', 'पुष्टि करें', 'पुष्टि']],
  ['issue', ['change issue', 'change description', 'ಸಮಸ್ಯೆ ಬದಲಿಸಿ', 'समस्या बदलें']],
  ['location', ['change location', 'change place', 'ಸ್ಥಳ ಬದಲಿಸಿ', 'जगह बदलें', 'स्थान बदलें']],
  ['duration', ['change duration', 'change days', 'ಅವಧಿ ಬದಲಿಸಿ', 'अवधि बदलें']],
  ['hazard', ['change safety', 'change hazard', 'ಸುರಕ್ಷತೆ ಬದಲಿಸಿ', 'सुरक्षा बदलें']],
  ['send', ['submit', 'submit report', 'ಸಲ್ಲಿಸಿ', 'ದೂರು ಸಲ್ಲಿಸಿ', 'दर्ज करें', 'शिकायत दर्ज करें']],
  ['separate', ['separate', 'report separately', 'ಪ್ರತ್ಯೇಕ', 'ಪ್ರತ್ಯೇಕವಾಗಿ ಸಲ್ಲಿಸಿ', 'अलग', 'अलग दर्ज करें']],
  ['unsure', ['unsure', "i'm not sure", 'i am not sure', 'ಖಚಿತವಿಲ್ಲ', 'ಖಚಿತ ಇಲ್ಲ', 'पक्का नहीं', 'पता नहीं']],
  ['first', ['link one', 'link 1', 'link first', 'ಒಂದು ಜೋಡಿಸಿ', '೧ ಜೋಡಿಸಿ', '1 ಜೋಡಿಸಿ', 'एक जोड़ें', '१ जोड़ें', '1 जोड़ें']],
  ['second', ['link two', 'link 2', 'link second', 'ಎರಡು ಜೋಡಿಸಿ', '೨ ಜೋಡಿಸಿ', '2 ಜೋಡಿಸಿ', 'दो जोड़ें', '२ जोड़ें', '2 जोड़ें']],
  ['third', ['link three', 'link 3', 'link third', 'ಮೂರು ಜೋಡಿಸಿ', '೩ ಜೋಡಿಸಿ', '3 ಜೋಡಿಸಿ', 'तीन जोड़ें', '३ जोड़ें', '3 जोड़ें']],
];

function normalizeReply(text) {
  return text.normalize('NFC').toLowerCase().replace(/’/g, "'").replace(/[^\p{L}\p{M}\p{N}'\s]/gu, ' ').trim().replace(/\s+/g, ' ');
}

const commands = new Map(replies.flatMap(([command, phrases]) => phrases.map(phrase => [normalizeReply(phrase), command])));

export function voiceCommand(text) {
  return commands.get(normalizeReply(text));
}
