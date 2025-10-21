const logger = (req, res, next) => {
  const start = Date.now();
  
  // Capture original end function
  const originalEnd = res.end;
  
  // Override end function to log after response
  res.end = function(...args) {
    const duration = Date.now() - start;
    const timestamp = new Date().toISOString();
    
    // Get client info
    const ip = req.ip || req.connection.remoteAddress || 'unknown';
    const userAgent = req.get('User-Agent') || 'unknown';
    
    // Log request info
    console.log(`[${timestamp}] ${req.method} ${req.originalUrl} - ${res.statusCode} - ${duration}ms - IP: ${ip}`);
    
    // Log errors
    if (res.statusCode >= 400) {
      console.error(`[ERROR] ${req.method} ${req.originalUrl} - ${res.statusCode} - User-Agent: ${userAgent}`);
    }
    
    // Call original end function
    originalEnd.apply(this, args);
  };
  
  next();
};

module.exports = logger;