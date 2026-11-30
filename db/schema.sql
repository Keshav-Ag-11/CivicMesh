CREATE EXTENSION IF NOT EXISTS vector;
CREATE TABLE IF NOT EXISTS incidents (
 id uuid PRIMARY KEY, category text NOT NULL, description text NOT NULL,
 location text NOT NULL, lat double precision NOT NULL, lon double precision NOT NULL,
 embedding vector(8) NOT NULL, department text NOT NULL, priority integer NOT NULL,
 status text NOT NULL DEFAULT 'Submitted', review boolean NOT NULL DEFAULT false,
 deadline timestamptz NOT NULL, updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS complaints (
 id uuid PRIMARY KEY, reference text UNIQUE NOT NULL, token text UNIQUE NOT NULL,
 incident_id uuid REFERENCES incidents(id), description text NOT NULL,
 language text NOT NULL, idempotency_key text UNIQUE NOT NULL,
 payload_hash text NOT NULL, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS requests (
 id uuid PRIMARY KEY, complaint_id uuid REFERENCES complaints(id),
 kind text NOT NULL, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS metadata (key text PRIMARY KEY);
