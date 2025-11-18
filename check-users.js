const Database = require('better-sqlite3');
const path = require('path');
const os = require('os');

const dbPath = path.join(os.homedir(), 'AppData', 'Roaming', 'quick-screening', 'quickscreening.db');
console.log('Database path:', dbPath);

try {
  const db = new Database(dbPath, { readonly: true });
  
  console.log('\n=== ALL USERS ===');
  const users = db.prepare('SELECT id, username, email, role, full_name FROM users').all();
  console.table(users);
  
  console.log('\n=== PASSWORD HASHES ===');
  const hashes = db.prepare('SELECT username, password_hash FROM users').all();
  hashes.forEach(h => {
    console.log(`${h.username}: ${h.password_hash}`);
  });
  
  db.close();
} catch (error) {
  console.error('Error:', error.message);
}
