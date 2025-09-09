import React, { useState, useEffect } from 'react';

// Simple Logger Implementation
class Logger {
  constructor(config) {
    this.config = config;
    this.token = null;
    this.baseURL = 'http://20.244.56.144/evaluation-service';
  }

  async authenticate() {
    try {
      const response = await fetch(`${this.baseURL}/auth`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(this.config)
      });
      
      if (response.ok) {
        const data = await response.json();
        this.token = data.access_token;
        return true;
      }
    } catch (error) {
      console.error('Auth failed:', error);
    }
    return false;
  }

  async log(stack, level, packageName, message) {
    try {
      if (!this.token) await this.authenticate();

      await fetch(`${this.baseURL}/logs`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.token}`
        },
        body: JSON.stringify({ stack, level, package: packageName, message })
      });

      console.log(`[${level.toUpperCase()}] ${message}`);
    } catch (error) {
      console.error('Logging failed:', error);
    }
  }
}

// Logger Configuration
const logger = new Logger({
  email: "your-email@university.edu",
  name: "Your Name",
  rollNo: "your-roll-number", 
  accessCode: "your-access-code",
  clientID: "your-client-id",
  clientSecret: "your-client-secret"
});

const URLShortener = () => {
  const [urls, setUrls] = useState([]);
  const [inputUrl, setInputUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  // Load URLs from localStorage
  useEffect(() => {
    const saved = localStorage.getItem('shortened-urls');
    if (saved) {
      setUrls(JSON.parse(saved));
      logger.log('frontend', 'info', 'component', 'Loaded URLs from storage');
    }
  }, []);

  // Save URLs to localStorage
  const saveUrls = (newUrls) => {
    localStorage.setItem('shortened-urls', JSON.stringify(newUrls));
    setUrls(newUrls);
  };

  // Generate short code
  const generateShortCode = () => {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let result = '';
    for (let i = 0; i < 6; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
  };

  // Validate URL
  const isValidUrl = (url) => {
    try {
      new URL(url.startsWith('http') ? url : `https://${url}`);
      return true;
    } catch {
      return false;
    }
  };

  // Create short URL
  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!inputUrl.trim()) {
      setMessage('Please enter a URL');
      logger.log('frontend', 'warn', 'component', 'Empty URL submission attempted');
      return;
    }

    if (!isValidUrl(inputUrl)) {
      setMessage('Please enter a valid URL');
      logger.log('frontend', 'error', 'component', `Invalid URL: ${inputUrl}`);
      return;
    }

    setLoading(true);
    logger.log('frontend', 'info', 'component', `Creating short URL for: ${inputUrl}`);

    try {
      const normalizedUrl = inputUrl.startsWith('http') ? inputUrl : `https://${inputUrl}`;
      const shortCode = generateShortCode();
      const shortUrl = `https://short.ly/${shortCode}`;

      const newUrl = {
        id: Date.now(),
        original: normalizedUrl,
        short: shortUrl,
        code: shortCode,
        clicks: 0,
        created: new Date().toISOString()
      };

      const updatedUrls = [newUrl, ...urls];
      saveUrls(updatedUrls);

      setMessage(`Short URL created: ${shortUrl}`);
      setInputUrl('');
      
      logger.log('frontend', 'info', 'component', `Short URL created: ${shortUrl}`);
      
    } catch (error) {
      setMessage('Error creating short URL');
      logger.log('frontend', 'error', 'component', `Error: ${error.message}`);
    }

    setLoading(false);
  };

  // Handle URL click
  const handleClick = async (url) => {
    const updatedUrls = urls.map(u => 
      u.id === url.id ? { ...u, clicks: u.clicks + 1 } : u
    );
    saveUrls(updatedUrls);
    
    logger.log('frontend', 'info', 'component', `URL clicked: ${url.short}`);
    window.open(url.original, '_blank');
  };

  // Copy to clipboard
  const copyToClipboard = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      setMessage('Copied to clipboard!');
      logger.log('frontend', 'info', 'component', 'URL copied to clipboard');
    } catch {
      setMessage('Copy failed');
    }
  };

  // Delete URL
  const deleteUrl = (id) => {
    const updatedUrls = urls.filter(u => u.id !== id);
    saveUrls(updatedUrls);
    logger.log('frontend', 'info', 'component', 'URL deleted');
  };

  // Calculate stats
  const totalClicks = urls.reduce((sum, url) => sum + url.clicks, 0);
  const avgClicks = urls.length ? (totalClicks / urls.length).toFixed(1) : 0;

  return (
    <div style={{ 
      maxWidth: '800px', 
      margin: '0 auto', 
      padding: '20px',
      fontFamily: 'Arial, sans-serif'
    }}>
      {/* Header */}
      <h1 style={{ textAlign: 'center', color: '#333', marginBottom: '30px' }}>
        URL Shortener
      </h1>

      {/* URL Input Form */}
      <form onSubmit={handleSubmit} style={{ marginBottom: '30px' }}>
        <div style={{ display: 'flex', gap: '10px', marginBottom: '10px' }}>
          <input
            type="text"
            value={inputUrl}
            onChange={(e) => setInputUrl(e.target.value)}
            placeholder="Enter your long URL here..."
            style={{
              flex: 1,
              padding: '10px',
              border: '1px solid #ddd',
              borderRadius: '4px',
              fontSize: '16px'
            }}
          />
          <button
            type="submit"
            disabled={loading}
            style={{
              padding: '10px 20px',
              backgroundColor: loading ? '#ccc' : '#007bff',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              cursor: loading ? 'not-allowed' : 'pointer'
            }}
          >
            {loading ? 'Creating...' : 'Shorten'}
          </button>
        </div>

        {message && (
          <p style={{ 
            color: message.includes('Error') || message.includes('valid') ? '#dc3545' : '#28a745',
            margin: '10px 0'
          }}>
            {message}
          </p>
        )}
      </form>

      {/* Statistics */}
      {urls.length > 0 && (
        <div style={{ 
          backgroundColor: '#f8f9fa',
          padding: '15px',
          borderRadius: '4px',
          marginBottom: '20px',
          display: 'flex',
          justifyContent: 'space-around',
          textAlign: 'center'
        }}>
          <div>
            <strong>{urls.length}</strong>
            <br />URLs Created
          </div>
          <div>
            <strong>{totalClicks}</strong>
            <br />Total Clicks
          </div>
          <div>
            <strong>{avgClicks}</strong>
            <br />Avg Clicks
          </div>
        </div>
      )}

      {/* URL List */}
      <div>
        <h3>Your URLs</h3>
        {urls.length === 0 ? (
          <p style={{ textAlign: 'center', color: '#666' }}>
            No URLs created yet. Create your first short URL above!
          </p>
        ) : (
          <div>
            {urls.map((url) => (
              <div
                key={url.id}
                style={{
                  border: '1px solid #ddd',
                  borderRadius: '4px',
                  padding: '15px',
                  marginBottom: '10px',
                  backgroundColor: 'white'
                }}
              >
                <div style={{ marginBottom: '10px' }}>
                  <strong>Short URL:</strong>{' '}
                  <a
                    href="#"
                    onClick={(e) => {
                      e.preventDefault();
                      handleClick(url);
                    }}
                    style={{ color: '#007bff', textDecoration: 'none' }}
                  >
                    {url.short}
                  </a>
                  <button
                    onClick={() => copyToClipboard(url.short)}
                    style={{
                      marginLeft: '10px',
                      padding: '2px 8px',
                      fontSize: '12px',
                      border: '1px solid #007bff',
                      backgroundColor: 'white',
                      color: '#007bff',
                      borderRadius: '3px',
                      cursor: 'pointer'
                    }}
                  >
                    Copy
                  </button>
                </div>
                
                <div style={{ marginBottom: '10px', fontSize: '14px', color: '#666' }}>
                  <strong>Original:</strong> {url.original}
                </div>
                
                <div style={{ 
                  display: 'flex', 
                  justifyContent: 'space-between', 
                  alignItems: 'center',
                  fontSize: '12px',
                  color: '#666'
                }}>
                  <span>
                    Clicks: {url.clicks} | Created: {new Date(url.created).toLocaleDateString()}
                  </span>
                  <button
                    onClick={() => deleteUrl(url.id)}
                    style={{
                      padding: '2px 8px',
                      fontSize: '12px',
                      border: '1px solid #dc3545',
                      backgroundColor: 'white',
                      color: '#dc3545',
                      borderRadius: '3px',
                      cursor: 'pointer'
                    }}
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Mobile responsive styles */}
      <style jsx>{`
        @media (max-width: 768px) {
          .container {
            padding: 10px;
          }
          .form-row {
            flex-direction: column;
          }
          .form-row > * {
            margin-bottom: 10px;
          }
          .stats {
            flex-direction: column;
            gap: 10px;
          }
        }
      `}</style>
    </div>
  );
};

export default URLShortener;