import { randomBytes, randomUUID } from 'node:crypto';
import { departments, locations } from '../server/domain.js';
import { embed } from '../server/embeddings.js';
import { demoWardLocations } from './demo-ward-locations.js';

const descriptions = {
  drainage: ['Drain cover needs maintenance', 'Blocked drain for 4 days', 'Drain overflow creating immediate danger'],
  pothole: ['Small pothole needs patching', 'Pothole blocking a lane', 'Deep pothole has caused an injury'],
  garbage: ['Garbage needs collection', 'Garbage blocking the footpath', 'Garbage fire beside a walkway'],
  streetlight: ['Streetlight flickers at night', 'Streetlight out for 4 days', 'Exposed wire near streetlight'],
};
const categories = Object.keys(descriptions);
const deadlineHours = [120, 48, 4];
const [indiranagar, koramangala, jayanagar] = locations;

// Keep the intake locations in the queue, including the Indiranagar drain used in the walkthrough.
export const demoIncidents = [
  { ...jayanagar, category: 'garbage' },
  { ...indiranagar, category: 'drainage' },
  { ...koramangala, category: 'streetlight' },
  ...demoWardLocations.map(([name, lat, lon], index) => ({
    name, lat, lon, category: categories[index % categories.length],
  })),
].map((site, index) => {
  const priorityIndex = index % deadlineHours.length;
  return {
    ...site,
    description: descriptions[site.category][priorityIndex],
    priority: priorityIndex + 1,
    deadlineHours: deadlineHours[priorityIndex],
  };
});

async function removeLegacyFixtures(client) {
  // Preserve any legacy incident with another complaint or a tracking request.
  const { rows } = await client.query(`
    DELETE FROM complaints AS fixture
    WHERE EXISTS (SELECT 1 FROM metadata WHERE key = 'seed-v1')
      AND fixture.payload_hash = 'seed'
      AND fixture.idempotency_key ~ '^seed-[0-9]+$'
      AND fixture.reference ~ '^SYNTHETIC-[0-9]+$'
      AND NOT EXISTS (SELECT 1 FROM requests WHERE complaint_id = fixture.id)
      AND NOT EXISTS (
        SELECT 1 FROM complaints AS linked
        WHERE linked.incident_id = fixture.incident_id AND linked.id <> fixture.id
      )
    RETURNING incident_id`);

  await client.query(`
    DELETE FROM incidents AS incident
    WHERE incident.id = ANY($1::uuid[])
      AND NOT EXISTS (SELECT 1 FROM complaints WHERE incident_id = incident.id)`,
  [rows.map(row => row.incident_id)]);
}

export async function seed(pool) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query('SELECT pg_advisory_xact_lock(42192)');
    const { rowCount } = await client.query("SELECT 1 FROM metadata WHERE key = 'seed-v2'");
    if (!rowCount) {
      await removeLegacyFixtures(client);

      for (const [index, incident] of demoIncidents.entries()) {
        const { name, lat, lon, category, description, priority, deadlineHours } = incident;
        const id = randomUUID();
        await client.query(`
          INSERT INTO incidents (id, category, description, location, lat, lon, embedding, department, priority, deadline)
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, now() + ($10::int * interval '1 hour'))`,
        [id, category, description, name, lat, lon, await embed(description), departments[category], priority, deadlineHours]);
        await client.query(`
          INSERT INTO complaints (id, reference, token, incident_id, description, language, idempotency_key, payload_hash)
          VALUES ($1, $2, $3, $4, $5, 'en-IN', $6, 'seed')`,
        [randomUUID(), `SYNTHETIC-V2-${index + 1}`, randomBytes(32).toString('hex'), id, description, `seed-v2-${index + 1}`]);
      }

      await client.query("INSERT INTO metadata (key) VALUES ('seed-v2')");
    }
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}
