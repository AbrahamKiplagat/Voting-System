const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGODB_URI, {
      // These options are recommended for production
      useNewUrlParser: true,
      useUnifiedTopology: true,
      serverSelectionTimeoutMS: 5000, // Timeout after 5 seconds
      socketTimeoutMS: 45000, // Close sockets after 45 seconds
      family: 4, // Use IPv4, skip trying IPv6
      maxPoolSize: 10, // Maintain up to 10 socket connections
      minPoolSize: 5, // Maintain at least 5 socket connections
    });

    console.log('✅ MongoDB Atlas Connected Successfully!');
    console.log(`📦 Database: ${conn.connection.name}`);
    console.log(`🌐 Host: ${conn.connection.host}`);
    console.log(`🔌 Connection Pool Size: ${conn.connection.client.options.maxPoolSize}`);
    
    // Monitor connection pool
    setInterval(() => {
      const poolSize = conn.connection.client.s.pool ? 
        conn.connection.client.s.pool.size : 0;
      console.log(`📊 Active connections: ${poolSize}`);
    }, 60000); // Log every minute
    
    // Handle connection events
    mongoose.connection.on('error', (err) => {
      console.error('MongoDB connection error:', err);
    });

    mongoose.connection.on('disconnected', () => {
      console.log('MongoDB disconnected - attempting to reconnect...');
    });

    mongoose.connection.on('reconnected', () => {
      console.log('MongoDB reconnected successfully');
    });

    return conn;
  } catch (error) {
    console.error('❌ MongoDB connection error:', error.message);
    
    // Detailed error handling
    if (error.message.includes('bad auth')) {
      console.error('🔧 Fix: Check your username and password in MONGODB_URI');
      console.error('   Make sure special characters in password are URL encoded');
    } else if (error.message.includes('ENOTFOUND')) {
      console.error('🔧 Fix: Check your internet connection and cluster name');
      console.error('   Verify your IP is whitelisted in Atlas Network Access');
    } else if (error.message.includes('timed out')) {
      console.error('🔧 Fix: Add your IP to Atlas Network Access');
      console.error('   Or temporarily allow 0.0.0.0/0 for testing');
    }
    
    process.exit(1);
  }
};

module.exports = connectDB;