const crypto = require('crypto');

const targetHash = 'f88a9a2ca91a3889fd073583ea72735346bc8b34c1da7b55ca64390fa61bd953';

const testPasswords = [
  'Abcdef@123',
  'abcdef@123',
  'Abcdef123',
  'rishant',
  'Rishant',
  'password123',
  'Password123',
  'Rishant@123',
  'rishant@123'
];

console.log('Target hash from database:', targetHash);
console.log('\nTesting passwords:\n');

testPasswords.forEach(p => {
  const hash = crypto.createHash('sha256').update(p).digest('hex');
  const match = hash === targetHash ? ' ✓ MATCH!' : '';
  console.log(`Password: "${p}" -> ${hash}${match}`);
});
