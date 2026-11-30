const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const USERS_FILE = path.join(__dirname, 'data', 'users.json');

/**
 * Genera un hash scrypt con salt aleatorio para almacenar contraseñas de forma segura.
 */
function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  const derived = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

/**
 * Verifica una contraseña contra un hash almacenado en formato "salt:hash".
 */
function verifyPassword(password, storedHash) {
  if (!storedHash || !storedHash.includes(':')) return false;
  const [salt, expectedHex] = storedHash.split(':');
  if (!salt || !expectedHex) return false;
  const derived = crypto.scryptSync(String(password), salt, 64);
  const expected = Buffer.from(expectedHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

/**
 * Carga el mapa de usuarios locales desde dashboard/data/users.json.
 * Si no existe, inicializa el archivo con un usuario por defecto.
 */
function ensureUsersFile() {
  const dir = path.dirname(USERS_FILE);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  if (!fs.existsSync(USERS_FILE)) {
    const initialUsers = {
      admin: {
        passwordHash: hashPassword('brote2026'),
        updatedAt: new Date().toISOString(),
      },
    };
    fs.writeFileSync(USERS_FILE, JSON.stringify(initialUsers, null, 2), 'utf-8');
    console.log('🔐 Archivo local de usuarios creado en dashboard/data/users.json (usuario inicial: admin / brote2026)');
  }
}

function loadUsers() {
  ensureUsersFile();
  try {
    const raw = fs.readFileSync(USERS_FILE, 'utf-8');
    return JSON.parse(raw) || {};
  } catch (err) {
    console.error('⚠️ Error leyendo users.json:', err.message);
    return {};
  }
}

function saveUsers(users) {
  const dir = path.dirname(USERS_FILE);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2), 'utf-8');
}

function verifyUser(username, password) {
  if (!username || !password) return false;
  const cleanUser = String(username).trim();
  const users = loadUsers();
  const record = users[cleanUser];
  if (!record || !record.passwordHash) return false;
  return verifyPassword(password, record.passwordHash);
}

function upsertUser(username, password) {
  const cleanUser = String(username).trim();
  if (!cleanUser || !password) {
    throw new Error('Debes indicar usuario y contraseña válidos.');
  }
  const users = loadUsers();
  const existed = Boolean(users[cleanUser]);
  users[cleanUser] = {
    passwordHash: hashPassword(password),
    updatedAt: new Date().toISOString(),
  };
  saveUsers(users);
  return existed ? 'updated' : 'created';
}

function deleteUser(username) {
  const cleanUser = String(username).trim();
  const users = loadUsers();
  if (!users[cleanUser]) return false;
  delete users[cleanUser];
  saveUsers(users);
  return true;
}

function listUsers() {
  const users = loadUsers();
  return Object.entries(users).map(([username, info]) => ({
    username,
    updatedAt: info.updatedAt || null,
  }));
}

module.exports = {
  USERS_FILE,
  verifyUser,
  upsertUser,
  deleteUser,
  listUsers,
  ensureUsersFile,
};
