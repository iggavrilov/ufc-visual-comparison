const https = require('https');
const fs = require('fs');
const { parseString } = require('xml2js');

// Function to fetch content from a URL with proper headers
function fetchContent(url) {
    return new Promise((resolve, reject) => {
        const options = {
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
            }
        };
        
        https.get(url, options, (res) => {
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

// Function to extract sitemap URLs from robots.txt
function extractSitemapsFromRobots(robotsContent) {
    const sitemaps = [];
    const lines = robotsContent.split('\n');
    
    for (const line of lines) {
        const match = line.match(/^Sitemap:\s*(https?:\/\/[^\s]+)/i);
        if (match) {
            sitemaps.push(match[1]);
        }
    }
    
    return sitemaps;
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

// Function to scrape URLs from HTML content (fallback method)
function scrapeUrlsFromHTML(htmlContent, baseUrl) {
    const urls = [];
    const urlRegex = /href=["']([^"']+)["']/g;
    let match;
    
    while ((match = urlRegex.exec(htmlContent)) !== null) {
        const href = match[1];
        if (href.startsWith('/') || href.startsWith(baseUrl)) {
            try {
                const fullUrl = href.startsWith('/') ? baseUrl + href : href;
                const urlObj = new URL(fullUrl);
                if (urlObj.origin === baseUrl) {
                    urls.push(fullUrl);
                }
            } catch (error) {
                // Skip invalid URLs
            }
        }
    }
    
    return [...new Set(urls)];
}

// Main function to fetch UFC sitemap URLs
async function fetchUFCSitemapUrls() {
    try {
        console.log('Fetching UFC.com sitemap...');
        
        const baseUrl = 'https://www.ufc.com';
        let allUrls = [];
        
        // Step 1: Try to get robots.txt first
        try {
            console.log('Checking robots.txt...');
            const robotsContent = await fetchContent(`${baseUrl}/robots.txt`);
            const sitemapUrls = extractSitemapsFromRobots(robotsContent);
            
            if (sitemapUrls.length > 0) {
                console.log(`Found ${sitemapUrls.length} sitemap(s) in robots.txt`);
                
                for (const sitemapUrl of sitemapUrls) {
                    try {
                        console.log(`Fetching sitemap: ${sitemapUrl}`);
                        const xmlContent = await fetchContent(sitemapUrl);
                        
                        // Check if it's XML
                        if (xmlContent.trim().startsWith('<?xml') || xmlContent.trim().startsWith('<')) {
                            const urls = await parseSitemap(xmlContent);
                            allUrls = allUrls.concat(urls);
                        } else {
                            console.log(`Sitemap ${sitemapUrl} is not valid XML`);
                        }
                    } catch (error) {
                        console.log(`Failed to fetch sitemap ${sitemapUrl}: ${error.message}`);
                    }
                }
            }
        } catch (error) {
            console.log(`Failed to fetch robots.txt: ${error.message}`);
        }
        
        // Step 2: Try common sitemap locations
        if (allUrls.length === 0) {
            const commonSitemapUrls = [
                `${baseUrl}/sitemap.xml`,
                `${baseUrl}/sitemap_index.xml`,
                `${baseUrl}/sitemap/sitemap.xml`,
                `${baseUrl}/sitemap/sitemap_index.xml`
            ];
            
            for (const sitemapUrl of commonSitemapUrls) {
                try {
                    console.log(`Trying: ${sitemapUrl}`);
                    const xmlContent = await fetchContent(sitemapUrl);
                    
                    if (xmlContent.trim().startsWith('<?xml') || xmlContent.trim().startsWith('<')) {
                        const urls = await parseSitemap(xmlContent);
                        allUrls = allUrls.concat(urls);
                        if (allUrls.length > 0) break;
                    }
                } catch (error) {
                    console.log(`Failed to fetch ${sitemapUrl}: ${error.message}`);
                }
            }
        }
        
        // Step 3: If no sitemap found, try to scrape the homepage for links
        if (allUrls.length === 0) {
            try {
                console.log('No sitemap found, scraping homepage for links...');
                const homepageContent = await fetchContent(baseUrl);
                const scrapedUrls = scrapeUrlsFromHTML(homepageContent, baseUrl);
                allUrls = allUrls.concat(scrapedUrls);
            } catch (error) {
                console.log(`Failed to scrape homepage: ${error.message}`);
            }
        }
        
        // Step 4: If still no URLs, use fallback common URLs
        if (allUrls.length === 0) {
            console.log('No URLs found, using fallback common UFC URLs...');
            allUrls = generateCommonUFCUrls();
        }
        
        // Extract relative paths from full URLs
        const relativePaths = extractRelativePaths(allUrls, baseUrl);
        
        // Remove duplicates and sort
        const uniquePaths = [...new Set(relativePaths)].sort();
        
        // Filter out common non-content paths
        const filteredPaths = uniquePaths.filter(path => {
            const excludePatterns = [
                /\.(css|js|png|jpg|jpeg|gif|svg|ico|woff|woff2|ttf|eot)$/i,
                /^\/api\//,
                /^\/admin\//,
                /^\/login/,
                /^\/logout/,
                /^\/search/,
                /^\/cart/,
                /^\/checkout/,
                /^\/account/,
                /^\/privacy/,
                /^\/terms/,
                /^\/cookies/,
                /^\/sitemap/,
                /^\/robots/
            ];
            
            return !excludePatterns.some(pattern => pattern.test(path));
        });
        
        // Write to urls.txt
        fs.writeFileSync('urls.txt', filteredPaths.join('\n'));
        
        console.log(`Successfully extracted ${filteredPaths.length} unique URLs`);
        console.log('URLs have been saved to urls.txt');
        
        return filteredPaths;
        
    } catch (error) {
        console.error('Error fetching UFC sitemap:', error);
        throw error;
    }
}

// Fallback function to generate common UFC URLs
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
        '/rankings/womens-featherweight',
        '/news/latest',
        '/news/featured',
        '/events/upcoming',
        '/events/past',
        '/athletes/men',
        '/athletes/women',
        '/tickets/upcoming-events',
        '/ufc-fight-pass-invitational/events',
        '/road-to-ufc/events',
        '/dwcs/events',
        '/ufc-hall-of-fame/members',
        '/connect/community',
        '/foundation/about'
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
