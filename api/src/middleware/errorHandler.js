const errorHandler = (err, req, res, next) => {
  console.error('Error Stack:', err.stack);

  // Default error
  let error = {
    message: err.message || 'Erro interno do servidor',
    status: err.status || 500,
    code: err.code || 'INTERNAL_ERROR'
  };

  // Database errors
  if (err.code === '23505') { // Unique violation
    error = {
      message: 'Dados duplicados',
      status: 409,
      code: 'DUPLICATE_ENTRY'
    };
  }

  if (err.code === '23503') { // Foreign key violation
    error = {
      message: 'Referência inválida',
      status: 400,
      code: 'INVALID_REFERENCE'
    };
  }

  // Validation errors
  if (err.name === 'ValidationError') {
    error = {
      message: 'Dados inválidos',
      status: 400,
      code: 'VALIDATION_ERROR',
      details: err.details
    };
  }

  // CORS errors
  if (err.message && err.message.includes('CORS')) {
    error = {
      message: 'Acesso negado - origem não permitida',
      status: 403,
      code: 'CORS_ERROR'
    };
  }

  // Rate limit errors
  if (err.code === 'RATE_LIMIT_EXCEEDED') {
    error = {
      message: 'Muitas tentativas. Tente novamente mais tarde.',
      status: 429,
      code: 'RATE_LIMIT_EXCEEDED'
    };
  }

  // Send error response
  res.status(error.status).json({
    success: false,
    error: error.message,
    code: error.code,
    ...(error.details && { details: error.details }),
    ...(process.env.NODE_ENV === 'development' && { 
      stack: err.stack,
      originalError: err.message 
    }),
    timestamp: new Date().toISOString()
  });
};

module.exports = errorHandler;