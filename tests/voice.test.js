import assert from 'node:assert/strict';
import test from 'node:test';
import { extract } from '../server/domain.js';
import { voiceCommand } from '../src/voiceGuide.js';

test('recognises guided confirmations, corrections and numbered matches across the three languages', () => {
  assert.equal(voiceCommand('Confirm.'), 'confirm');
  assert.equal(voiceCommand('ಅವಧಿ ಬದಲಿಸಿ'), 'duration');
  assert.equal(voiceCommand('पुष्टि करें।'), 'confirm');
  assert.equal(voiceCommand('हाँ।'), 'yes');
  assert.equal(voiceCommand('ಇಲ್ಲ'), 'no');
  assert.equal(voiceCommand('link three'), 'third');
  assert.equal(voiceCommand('೨ ಜೋಡಿಸಿ'), 'second');
  assert.equal(voiceCommand('एक जोड़ें'), 'first');
  assert.equal(voiceCommand('I’m not sure.'), 'unsure');
  assert.equal(voiceCommand('शिकायत दर्ज करें'), 'send');
});

test('does not treat ambiguous or negated phrases as consent', () => {
  for (const reply of ["don't submit", 'no, link one', 'yes or no', 'link', 'do not confirm']) {
    assert.equal(voiceCommand(reply), undefined);
  }
});

test('recognises one spoken area and accepts zero days in all supported languages', () => {
  assert.equal(extract('ಇಂದಿರಾ ನಗರ').location, 'Indiranagar 100 Feet Road');
  assert.equal(extract('कोरमंगला').location, 'Koramangala 5th Block');
  assert.equal(extract('Jaya Nagar').location, 'Jayanagar 4th Block');
  assert.equal(extract('Indiranagar or Jayanagar').location, null);
  for (const phrase of ['zero days', 'ಸೊನ್ನೆ ದಿನ', 'शून्य दिन']) {
    assert.equal(extract(phrase).days, 0);
  }
  assert.equal(extract('-1 days').days, null);
});
