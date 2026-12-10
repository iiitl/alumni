# Database Backups, Restores & Scheduled Operations

## 1. Automated MongoDB Backups

If hosted on **MongoDB Atlas**, enable continuous cloud backups / scheduled daily snapshots on the cluster tier and retain snapshots for at least 30 days.

For self-hosted `mongodump` backups:

```bash
# Daily compressed archive backup
mongodump --uri="$MONGODB_URI" --archive="/var/backups/iiitl-alumni-$(date +%F).gz" --gzip
```

Encrypt backups before shipping off-host (e.g. to a private Cloudflare R2 / S3 bucket):

```bash
age -r "$BACKUP_PUBLIC_KEY" -o "backup-$(date +%F).gz.age" "backup-$(date +%F).gz"
```

## 2. Restore Runbook

1. Confirm target environment (`MONGODB_URI`) and stop write traffic or put the site into maintenance if restoring production.
2. Verify archive integrity before restoring:
   ```bash
   mongorestore --uri="$MONGODB_URI" --archive="/path/to/backup.gz" --gzip --dryRun
   ```
3. Perform restore (drop existing collections only when intentionally rolling back):
   ```bash
   mongorestore --uri="$MONGODB_URI" --archive="/path/to/backup.gz" --gzip --drop
   ```
4. Verify health check (`GET /api/health`) and verify `users`, `alumni`, `events`, `jobs`, and `auditlogs` counts.

## 3. Scheduled Alumni Refresh (`requeue-stale`)

Trigger `POST /api/cron/requeue-stale` with header `Authorization: Bearer <CRON_SECRET>` on a weekly schedule (or run `python -m alumni_scraper requeue --older-than-days 90` on the scraper host).
