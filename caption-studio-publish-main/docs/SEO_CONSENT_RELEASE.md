# SEO and measurement release

The public site serves 13 rendered pages with unique metadata, structured data, a sitemap and actual HTTP 404 responses. Google and Bing ownership and the initial sitemap submissions were completed through DNS in December.

This release coordinates Google Analytics and Google Ads consent in their shared tag queue. Both storage purposes receive explicit values before the first tag loads. Advertising personalization remains disabled. If browser storage cannot save a choice, measurement stays disabled. Withdrawal and cross-tab updates continue to stop collection.

Validation covers consent regression tests, frontend unit tests, lint, type checks, production build, public HTML and asset budgets. Hosted checks and deployment receipts are recorded in the local development log.
