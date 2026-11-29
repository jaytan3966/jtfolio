# Uptime checker

A Lambda that loads the site every 5 minutes and records the result in the `JTFolio`
DynamoDB table (`entityType: "UPTIME"`, one item per day). The homepage's uptime card
and status pill read from those items. It runs outside Vercel on purpose, so it still
notices when the site itself is down.

Cost: about 8,640 invocations and 8,640 small writes a month, well inside the AWS free tier.

## Try it locally (writes nothing)

```bash
DRY_RUN=1 SITE_URL=http://localhost:3000 node -e "import('./infra/uptime-checker/index.mjs').then(m => m.handler())"
```

## Deploy (AWS console)

1. **Lambda → Create function**: name `jtfolio-uptime-checker`, runtime **Node.js 22.x** (or newer),
   same region as the `JTFolio` table. Paste `index.mjs` into the code editor and deploy.
   (The AWS SDK v3 is built into the runtime, so there's nothing to install.)
2. **Configuration → General**: timeout **15 seconds**.
3. **Configuration → Environment variables**: `SITE_URL=https://jaydentan.vercel.app`
   (and `TABLE_NAME` only if your table isn't `JTFolio`).
4. **Configuration → Permissions**: open the execution role and add an inline policy:

   ```json
   {
     "Version": "2012-10-17",
     "Statement": [
       {
         "Effect": "Allow",
         "Action": "dynamodb:UpdateItem",
         "Resource": "arn:aws:dynamodb:<region>:<account-id>:table/JTFolio"
       }
     ]
   }
   ```

5. **Add trigger → EventBridge (CloudWatch Events)**: new rule, schedule expression
   `rate(5 minutes)`.
6. **Test** once from the console. A new `UPTIME` item for today should appear in the
   table, and **Admin → Integrations → Uptime monitor** should say *Running*.

## How the card reads it

- A day where every check passed is **operational**. Any failed check makes it **degraded**,
  and under 90% passing makes it **down**. Days with no checks show as empty bars.
- The percentage is passed checks ÷ all checks over the last 90 days.
- The status pill turns amber when the most recent check failed.
