-- Runs one time, when the Postgres volume is created.
-- The app connects as "app". Migrations run as the owner "postgres".
CREATE ROLE app LOGIN PASSWORD 'app';
GRANT CONNECT ON DATABASE platform TO app;
GRANT USAGE ON SCHEMA public TO app;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO app;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  GRANT USAGE, SELECT ON SEQUENCES TO app;
