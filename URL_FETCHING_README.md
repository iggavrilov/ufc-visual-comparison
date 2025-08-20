# UFC URL Fetching Scripts

This project includes scripts to dynamically fetch URLs from the UFC.com website for screenshot comparison testing.

## Available Scripts

### 1. Basic URL Fetcher (`fetch-ufc-urls.js`)
- Tries to fetch URLs from common sitemap locations
- Falls back to a predefined list of common UFC URLs
- Generates 29 URLs

### 2. Enhanced URL Fetcher (`fetch-ufc-urls-enhanced.js`)
- More comprehensive approach with multiple fallback methods
- Tries robots.txt, sitemap locations, and homepage scraping
- Generates 42 URLs with more detailed paths

## Usage

### Install Dependencies
```bash
npm install
```

### Run Basic URL Fetcher
```bash
npm run fetch-urls
```

### Run Enhanced URL Fetcher
```bash
npm run fetch-urls-enhanced
```

### Run Directly
```bash
node fetch-ufc-urls.js
node fetch-ufc-urls-enhanced.js
```

## Output

Both scripts save the extracted URLs to `urls.txt` in the project root. The URLs are:
- Relative paths (e.g., `/rankings`, `/events`)
- Sorted alphabetically
- Deduplicated
- Filtered to exclude non-content paths

## Generated URLs Include

- Homepage (`/`)
- Rankings (all weight classes)
- Events (upcoming, past)
- Athletes (men, women)
- News sections
- Tickets
- UFC programs (Fight Pass, Road to UFC, etc.)
- Foundation and community pages

## Notes

- The scripts handle cases where UFC.com doesn't expose public sitemaps
- They use fallback methods to ensure you always get a comprehensive list of URLs
- The enhanced version provides more detailed URL paths
- All URLs are validated and filtered to ensure they're valid UFC.com paths

## Customization

You can modify the `generateCommonUFCUrls()` function in either script to add or remove specific URL patterns based on your testing needs.
