# Anime World Database Backup

This directory may contain a local SQL backup of the Anime World database.

## Security

The compressed SQL backup and its checksum are intentionally excluded from Git. They contain real application data, including user records and content metadata. Do not upload them to GitHub or share them publicly.

## Current local backup

- `animeworld-rollback-6c153ea-full.sql.gz`
- `animeworld-rollback-6c153ea-full.sql.gz.sha256`

The backup was exported from the MySQL-compatible managed database and verified with `gzip -t` and SHA-256. It contains the application tables and migration history needed by the rollback-compatible project version.

## Restore

1. Create a new empty MySQL-compatible database.
2. Verify the checksum:

   ```bash
   cd backups
   sha256sum -c animeworld-rollback-6c153ea-full.sql.gz.sha256
   ```

3. Import the dump using the destination database credentials:

   ```bash
   gzip -cd animeworld-rollback-6c153ea-full.sql.gz | mysql --host=HOST --port=PORT --user=USER --password DATABASE_NAME
   ```

4. Set `DATABASE_URL` only in the hosting provider's protected Variables/Secrets panel. Never place it in Git or this README.

The image files referenced by `/manus-storage/` are separate from this SQL backup and must be migrated to the destination storage before the site is fully independent of Manus.
