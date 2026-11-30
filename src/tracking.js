const copy = {
  'en-IN': {
    statuses: { Submitted: 'Submitted', Assigned: 'Assigned', 'In Progress': 'In progress', Resolved: 'Resolved' },
    teams: { Drainage: 'Drainage', Roads: 'Roads', 'Solid Waste': 'Solid Waste', Electrical: 'Electrical', 'Manual Review': 'Manual Review' },
    unknownStatus: 'Status unavailable',
    unknownTeam: 'Team unavailable',
    listen: 'Hear status',
    speaking: 'Speaking…',
    unavailable: 'This device cannot read the status aloud in this language. You can read the status above.',
    message: (status, team, deadline) =>
      `This is a simulated update. Complaint status: ${status}. Team: ${team}.${deadline ? ` Target deadline: ${deadline}.` : ''}`,
  },
  'kn-IN': {
    statuses: { Submitted: 'ದೂರು ದಾಖಲಾಗಿದೆ', Assigned: 'ತಂಡಕ್ಕೆ ವಹಿಸಲಾಗಿದೆ', 'In Progress': 'ಕೆಲಸ ನಡೆಯುತ್ತಿದೆ', Resolved: 'ಪರಿಹರಿಸಲಾಗಿದೆ' },
    teams: { Drainage: 'ಚರಂಡಿ ವಿಭಾಗ', Roads: 'ರಸ್ತೆ ವಿಭಾಗ', 'Solid Waste': 'ಘನ ತ್ಯಾಜ್ಯ ವಿಭಾಗ', Electrical: 'ವಿದ್ಯುತ್ ವಿಭಾಗ', 'Manual Review': 'ಅಧಿಕಾರಿಗಳ ಪರಿಶೀಲನೆ' },
    unknownStatus: 'ಸ್ಥಿತಿ ಲಭ್ಯವಿಲ್ಲ',
    unknownTeam: 'ತಂಡದ ಮಾಹಿತಿ ಲಭ್ಯವಿಲ್ಲ',
    listen: 'ದೂರಿನ ಸ್ಥಿತಿ ಕೇಳಿ',
    speaking: 'ಧ್ವನಿ ಕೇಳಿಸುತ್ತಿದೆ…',
    unavailable: 'ಈ ಸಾಧನದಲ್ಲಿ ಈ ಭಾಷೆಯಲ್ಲಿ ದೂರಿನ ಸ್ಥಿತಿಯನ್ನು ಕೇಳಲು ಸಾಧ್ಯವಿಲ್ಲ. ದೂರಿನ ಸ್ಥಿತಿಯನ್ನು ಮೇಲೆ ಓದಬಹುದು.',
    message: (status, team, deadline) =>
      `ಇದು ಪ್ರಾತ್ಯಕ್ಷಿಕೆಯ ಮಾಹಿತಿ. ದೂರಿನ ಸ್ಥಿತಿ: ${status}. ತಂಡ: ${team}.${deadline ? ` ಗುರಿ ಸಮಯ: ${deadline}.` : ''}`,
  },
  'hi-IN': {
    statuses: { Submitted: 'शिकायत दर्ज है', Assigned: 'टीम को सौंप दी गई है', 'In Progress': 'काम जारी है', Resolved: 'समस्या हल हो गई है' },
    teams: { Drainage: 'जल निकासी', Roads: 'सड़क विभाग', 'Solid Waste': 'ठोस कचरा प्रबंधन', Electrical: 'विद्युत विभाग', 'Manual Review': 'अधिकारी की समीक्षा' },
    unknownStatus: 'स्थिति उपलब्ध नहीं है',
    unknownTeam: 'टीम की जानकारी उपलब्ध नहीं है',
    listen: 'शिकायत की स्थिति सुनें',
    speaking: 'आवाज़ चल रही है…',
    unavailable: 'इस डिवाइस पर इस भाषा में शिकायत की स्थिति सुनना उपलब्ध नहीं है। ऊपर शिकायत की स्थिति पढ़ें।',
    message: (status, team, deadline) =>
      `यह एक डेमो अपडेट है। शिकायत की स्थिति: ${status}। टीम: ${team}।${deadline ? ` लक्ष्य समय: ${deadline}।` : ''}`,
  },
};

export function trackingLanguage(stored, selected) {
  if (Object.hasOwn(copy, selected)) return selected;
  if (Object.hasOwn(copy, stored)) return stored;
  return 'en-IN';
}

export function trackingUpdate(complaint, language) {
  const selected = trackingLanguage(complaint.language, language);
  const strings = copy[selected];
  const status = Object.hasOwn(strings.statuses, complaint.status)
    ? strings.statuses[complaint.status]
    : strings.unknownStatus;
  const team = Object.hasOwn(strings.teams, complaint.department)
    ? strings.teams[complaint.department]
    : strings.unknownTeam;
  const date = new Date(complaint.deadline ?? '');
  const deadline = Number.isNaN(date.getTime()) ? '' : date.toLocaleString(selected, {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Asia/Kolkata',
  });

  return {
    language: selected,
    status,
    team,
    deadline,
    text: strings.message(status, team, deadline),
    listen: strings.listen,
    speaking: strings.speaking,
    unavailable: strings.unavailable,
  };
}
