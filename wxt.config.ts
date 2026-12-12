import { defineConfig } from 'wxt';

export default defineConfig({
  srcDir: '.',
  manifest: ({ browser }) => ({
    name:
      browser === 'firefox' || browser === 'safari'
        ? 'Domain Details: WHOIS & Domains'
        : 'Domain Details - RDAP, WHOIS & Marketplace Search',
    description:
      browser === 'safari'
        ? 'Research domains with RDAP, WHOIS, marketplace search, lander detection, and locally observed history.'
        : 'Research the current domain or a domain shown on marketplace landers. View registration data, sale listings, and observed history.',
    permissions: ['activeTab', 'contextMenus', 'scripting', 'storage'],
    host_permissions: [
      'https://api.domaindetails.com/*',
      'https://ext.domaindetails.com/*',
      'https://f.domaindetails.com/*',
    ],
    action: {
      default_title: 'Research this domain with Domain Details',
    },
    ...(browser === 'firefox'
      ? {
          browser_specific_settings: {
            gecko: {
              id: 'domain-details@simplebytes.com',
              strict_min_version: '140.0',
              data_collection_permissions: {
                required: ['searchTerms'],
                optional: ['technicalAndInteraction'],
              },
            },
            gecko_android: {
              strict_min_version: '142.0',
            },
          },
        }
      : {}),
  }),
  zip: {
    artifactTemplate: '{{name}}-{{version}}-{{browser}}.zip',
    sourcesTemplate: '{{name}}-{{version}}-sources.zip',
    excludeSources: [
      '*.zip',
      'build-artifacts/**',
      '.env*',
      '**/*.mobileprovision',
      'DerivedData/**',
      'fastlane/**',
      'safari/**',
      'store-graphics/**',
    ],
  },
});
