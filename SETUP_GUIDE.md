# Keyboard Fixed Version

This version fixes the mobile issue where the keyboard closes after typing one letter.

# Circle K Dealer Invoice Scanner — Launch Ready Setup

## What this version fixes

- No API key inside `index.html`
- Uses Netlify Function backend
- Uses Claude Vision through `/.netlify/functions/scan`
- Compresses invoice photos before scanning
- Adds confidence score
- Flags unclear scans as `Needs manager review`
- Exports clean Excel file
- Stores records locally on device
- Includes backend health check

## Important truth

No AI invoice scanner can promise 100% accuracy on every invoice photo. This app reduces mistakes by telling the AI not to guess, forcing JSON output, adding confidence, marking uncertain scans as review, and allowing manual edits before Excel export.

## Netlify setup

1. Upload this whole folder to Netlify.
2. Go to Site configuration → Environment variables.
3. Add:

```text
ANTHROPIC_API_KEY = your-new-sk-ant-api03-key
```

Optional:

```text
CLAUDE_MODEL = claude-sonnet-4-6
```

4. Redeploy.

## District manager demo checklist

1. Backend dot is green.
2. Scan one clear invoice.
3. Review extracted fields.
4. Download Excel.
5. Open Excel and show the organized data.

## Photo rules

- Good lighting
- Full invoice visible
- Avoid blur and strong angle
- Scan one invoice at a time for best accuracy
