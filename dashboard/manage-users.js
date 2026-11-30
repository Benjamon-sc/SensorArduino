#!/usr/bin/env node
/**
 * Herramienta local para gestionar usuarios del dashboard BroteConnect.
 * Uso:
 *   node manage-users.js list
 *   node manage-users.js set <usuario> <contraseña>
 *   node manage-users.js delete <usuario>
 */
const { upsertUser, deleteUser, listUsers, USERS_FILE } = require('./auth');

const [, , command, username, password] = process.argv;

if (command === 'list') {
  const users = listUsers();
  console.log(`📋 Usuarios registrados en ${USERS_FILE}:`);
  if (users.length === 0) {
    console.log('  (sin usuarios)');
  } else {
    for (const u of users) {
      console.log(`  - ${u.username} (actualizado: ${u.updatedAt || 'N/A'})`);
    }
  }
  process.exit(0);
}

if (command === 'set') {
  if (!username || !password) {
    console.error('❌ Uso: node manage-users.js set <usuario> <contraseña>');
    process.exit(1);
  }
  const action = upsertUser(username, password);
  console.log(`✅ Usuario "${username}" ${action === 'created' ? 'creado' : 'actualizado'} correctamente.`);
  process.exit(0);
}

if (command === 'delete') {
  if (!username) {
    console.error('❌ Uso: node manage-users.js delete <usuario>');
    process.exit(1);
  }
  const removed = deleteUser(username);
  if (!removed) {
    console.error(`⚠️ El usuario "${username}" no existe.`);
    process.exit(1);
  }
  console.log(`🗑️ Usuario "${username}" eliminado.`);
  process.exit(0);
}

console.log(`Gestor local de usuarios BroteConnect (${USERS_FILE})
Comandos disponibles:
  node manage-users.js list
  node manage-users.js set <usuario> <contraseña>
  node manage-users.js delete <usuario>`);
