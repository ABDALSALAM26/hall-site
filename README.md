# Hall catalog site (static)

Public, display-only catalog for the wedding hall. It renders from
`data/snapshot.json` and nothing else. No booking happens here: booking is
recorded in the hall's local app.

## How it stays current

The hall's app on the Windows PC publishes `data/snapshot.json` (plus new
photos in `assets/uploads/`) straight into this repository through the GitHub
API. Vercel rebuilds on every push, so the live site picks the change up in
about a minute.

Set this once in the app: **/admin → النشر**

| Field | Value |
|---|---|
| backend | `github` |
| repo | `mohamedmeslhy38/hall-site` |
| branch | `main` |
| token | a fine-grained personal access token, **Contents: Read and write** on this repo only |
| public URL | the Vercel URL |

Then press **نشر الآن**. Customer names, phones, receipts and the database are
never written here.
