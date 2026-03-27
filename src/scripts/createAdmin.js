const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
require('dotenv').config();

// Define Admin model directly in script to avoid model issues
const adminSchema = new mongoose.Schema({
  name: String,
  email: String,
  password: String,
  role: String,
  permissions: [String],
  isActive: { type: Boolean, default: true }
});

const Admin = mongoose.model('Admin', adminSchema);

const createInitialAdmin = async () => {
  try {
    console.log('🔌 Connecting to MongoDB Atlas...');
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to database\n');

    console.log('🔍 Checking for existing admin...');
    const adminExists = await Admin.findOne({ email: 'admin@votingsystem.com' });
    
    if (!adminExists) {
      console.log('📝 Creating admin user...');
      
      // Hash password
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash('Admin123!', salt);
      
      const admin = await Admin.create({
        name: 'Super Admin',
        email: 'admin@votingsystem.com',
        password: hashedPassword,
        role: 'superadmin',
        permissions: [
          'create_election', 'edit_election', 'delete_election',
          'manage_candidates', 'view_votes', 'view_users',
          'publish_results', 'view_reports'
        ],
        isActive: true
      });
      
      console.log('\n✅ Initial admin created successfully!');
      console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
      console.log('📧 Email: admin@votingsystem.com');
      console.log('🔑 Password: Admin123!');
      console.log('👑 Role: superadmin');
      console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
      console.log('\n⚠️  IMPORTANT: Change this password after first login!');
    } else {
      console.log('\n⚠️ Admin already exists');
      console.log('📧 Email: admin@votingsystem.com');
      console.log('💡 Use this email to login');
    }
    
    console.log('\n✅ Database setup complete!');
    await mongoose.connection.close();
    console.log('🔌 Database connection closed');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error creating admin:', error.message);
    console.error(error.stack);
    process.exit(1);
  }
};

createInitialAdmin();