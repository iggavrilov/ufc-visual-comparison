const https = require('https');
const fs = require('fs');
const { parseString } = require('xml2js');

// Function to fetch XML content from a URL
function fetchXML(url) {
    return new Promise((resolve, reject) => {
        https.get(url, (res) => {
            let data = '';
            
            res.on('data', (chunk) => {
                data += chunk;
            });
            
            res.on('end', () => {
                resolve(data);
            });
        }).on('error', (err) => {
            reject(err);
        });
    });
}

// Function to parse XML sitemap and extract URLs
function parseSitemap(xmlContent) {
    return new Promise((resolve, reject) => {
        parseString(xmlContent, (err, result) => {
            if (err) {
                reject(err);
                return;
            }
            
            const urls = [];
            
            // Handle both sitemap index and regular sitemap
            if (result.sitemapindex) {
                // This is a sitemap index, extract sitemap URLs
                const sitemaps = result.sitemapindex.sitemap || [];
                sitemaps.forEach(sitemap => {
                    if (sitemap.loc && sitemap.loc[0]) {
                        urls.push(sitemap.loc[0]);
                    }
                });
            } else if (result.urlset) {
                // This is a regular sitemap, extract page URLs
                const urlEntries = result.urlset.url || [];
                urlEntries.forEach(url => {
                    if (url.loc && url.loc[0]) {
                        urls.push(url.loc[0]);
                    }
                });
            }
            
            resolve(urls);
        });
    });
}

// Function to extract relative paths from full URLs
function extractRelativePaths(urls, baseUrl) {
    return urls.map(url => {
        try {
            const urlObj = new URL(url);
            if (urlObj.origin === baseUrl) {
                return urlObj.pathname + urlObj.search + urlObj.hash;
            }
        } catch (error) {
            console.warn(`Invalid URL: ${url}`);
        }
        return null;
    }).filter(path => path !== null);
}

// Main function to fetch UFC sitemap URLs
async function fetchUFCSitemapUrls() {
    try {
        console.log('Fetching UFC.com sitemap...');
        
        // Common sitemap URLs to try
        const sitemapUrls = [
            'https://www.ufc.com/sitemap.xml',
            'https://www.ufc.com/sitemap_index.xml',
            'https://www.ufc.com/robots.txt'
        ];
        
        let allUrls = [];
        
        // Try to fetch the main sitemap first
        for (const sitemapUrl of sitemapUrls) {
            try {
                console.log(`Trying: ${sitemapUrl}`);
                const xmlContent = await fetchXML(sitemapUrl);
                
                if (sitemapUrl.includes('robots.txt')) {
                    // Parse robots.txt to find sitemap location
                    const sitemapMatch = xmlContent.match(/Sitemap:\s*(https?:\/\/[^\s]+)/i);
                    if (sitemapMatch) {
                        console.log(`Found sitemap in robots.txt: ${sitemapMatch[1]}`);
                        const sitemapXml = await fetchXML(sitemapMatch[1]);
                        const sitemapUrls = await parseSitemap(sitemapXml);
                        allUrls = allUrls.concat(sitemapUrls);
                    }
                } else {
                    const urls = await parseSitemap(xmlContent);
                    allUrls = allUrls.concat(urls);
                }
                
                if (allUrls.length > 0) {
                    break;
                }
            } catch (error) {
                console.log(`Failed to fetch ${sitemapUrl}: ${error.message}`);
            }
        }
        
        if (allUrls.length === 0) {
            // If no sitemap found, try to scrape common UFC URLs
            console.log('No sitemap found, generating common UFC URLs...');
            allUrls = generateCommonUFCUrls();
        }
        
        // Extract relative paths from full URLs
        const relativePaths = extractRelativePaths(allUrls, 'https://www.ufc.com');
        
        // Remove duplicates and sort
        const uniquePaths = [...new Set(relativePaths)].sort();
        
        // Write to urls.txt
        fs.writeFileSync('urls.txt', uniquePaths.join('\n'));
        
        console.log(`Successfully extracted ${uniquePaths.length} unique URLs`);
        console.log('URLs have been saved to urls.txt');
        
        return uniquePaths;
        
    } catch (error) {
        console.error('Error fetching UFC sitemap:', error);
        throw error;
    }
}

// Fallback function to generate common UFC URLs if sitemap is not accessible
function generateCommonUFCUrls() {
    const baseUrl = 'https://www.ufc.com';
    const commonPaths = [
        '/',
        '/trending/all',
        '/rankings',
        '/events',
        '/athletes',
        '/tickets',
        '/ufc-fight-pass-invitational',
        '/road-to-ufc',
        '/dwcs',
        '/ufc-hall-of-fame',
        '/connect',
        '/foundation',
        '/news',
        '/schedule',
        '/results',
        '/rankings/mens-pound-for-pound',
        '/rankings/womens-pound-for-pound',
        '/rankings/mens-flyweight',
        '/rankings/mens-bantamweight',
        '/rankings/mens-featherweight',
        '/rankings/mens-lightweight',
        '/rankings/mens-welterweight',
        '/rankings/mens-middleweight',
        '/rankings/mens-light-heavyweight',
        '/rankings/mens-heavyweight',
        '/rankings/womens-strawweight',
        '/rankings/womens-flyweight',
        '/rankings/womens-bantamweight',
        '/rankings/womens-featherweight'
    ];
    
    return commonPaths.map(path => baseUrl + path);
}

// Run the script if called directly
if (require.main === module) {
    fetchUFCSitemapUrls()
        .then(urls => {
            console.log('Script completed successfully!');
        })
        .catch(error => {
            console.error('Script failed:', error);
            process.exit(1);
        });
}

module.exports = { fetchUFCSitemapUrls };
