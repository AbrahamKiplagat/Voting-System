const mongoose = require('mongoose');
require('dotenv').config();

const testConnection = async () => {
  console.log('🔌 Testing MongoDB Atlas Connection...');
  console.log('📡 Connection string (hidden):', process.env.MONGODB_URI.replace(/\/\/([^:]+):([^@]+)@/, '//***:***@'));
  
  try {
    // Attempt to connect
    await mongoose.connect(process.env.MONGODB_URI);
    
    console.log('✅ Connection successful!');
    console.log(`📦 Database: ${mongoose.connection.name}`);
    console.log(`🌐 Host: ${mongoose.connection.host}`);
    
    // Test if we can write to database
    const testCollection = mongoose.connection.collection('connection_test');
    await testCollection.insertOne({
      test: true,
      timestamp: new Date(),
      message: 'Test connection successful'
    });
    console.log('✅ Write operation successful');
    
    // Test reading
    const doc = await testCollection.findOne({ test: true });
    console.log('✅ Read operation successful');
    
    // Clean up
    await testCollection.deleteOne({ test: true });
    console.log('✅ Cleanup successful');
    
    await mongoose.connection.close();
    console.log('\n🎉 MongoDB Atlas is ready for your voting system!');
    
  } catch (error) {
    console.error('❌ Connection failed:', error.message);
    
    console.log('\n🔧 Troubleshooting:');
    if (error.message.includes('bad auth')) {
      console.log('1. ❌ Authentication failed - Check your username and password in .env');
      console.log('2. Make sure you changed the password after it was exposed');
      console.log('3. Verify the user exists in MongoDB Atlas Database Access');
    } else if (error.message.includes('ENOTFOUND')) {
      console.log('1. ❌ Cluster not found - Check your cluster name in connection string');
      console.log('2. Make sure you copied the full connection string from Atlas');
      console.log('3. Check your internet connection');
    } else if (error.message.includes('timed out')) {
      console.log('1. ❌ Connection timeout - Your IP may not be whitelisted');
      console.log('2. Go to MongoDB Atlas → Network Access → Add IP Address');
      console.log('3. Add your current IP or use 0.0.0.0/0 for testing');
    }
    
    process.exit(1);
  }
};

testConnection();