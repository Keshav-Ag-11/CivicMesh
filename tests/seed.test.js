import assert from 'node:assert/strict';
import test from 'node:test';
import { demoIncidents } from '../db/seed.js';
import { extract, locations, priority } from '../server/domain.js';

test('demo queue has 50 distinct locations and a balanced priority split', () => {
  assert.equal(demoIncidents.length, 50);
  assert.equal(new Set(demoIncidents.map(({ name }) => name)).size, 50);
  assert.equal(new Set(demoIncidents.map(({ lat, lon }) => `${lat},${lon}`)).size, 50);
  assert.deepEqual([1, 2, 3].map(level => demoIncidents.filter(incident => incident.priority === level).length), [17, 17, 16]);

  for (const incident of demoIncidents) {
    const details = extract(incident.description);
    assert.equal(details.category, incident.category, incident.name);
    assert.equal(priority(details), incident.priority, incident.name);
  }

  const [indiranagar] = locations;
  const drain = demoIncidents.find(incident => incident.name === indiranagar.name);
  assert.deepEqual(drain, {
    ...indiranagar, category: 'drainage', description: 'Blocked drain for 4 days', priority: 2, deadlineHours: 48,
  });
});
