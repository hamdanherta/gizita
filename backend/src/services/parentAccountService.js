const bcrypt = require('bcryptjs');
const { Op } = require('sequelize');
const { User, Puskesmas } = require('../models');

/**
 * Membuat akun login role 'orang_tua' secara otomatis atau dengan email/password kustom.
 * Mengembalikan objek { user, credentials: { nama, username, email, password } }.
 */
async function createParentUserAccount({
  nama_ibu,
  no_hp = null,
  email_akun = '',
  password_akun = '',
  puskesmas_id = null
}) {
  const cleanName = String(nama_ibu || 'orangtua').trim();
  const baseSlug =
    cleanName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '.')
      .replace(/^\.+|\.+$/g, '')
      .slice(0, 24) || 'ortu';

  // Generate username unik
  let username = baseSlug;
  let suffix = 1;
  while (await User.findOne({ where: { username } })) {
    const rand = Math.floor(10 + Math.random() * 89);
    username = `${baseSlug}${suffix === 1 ? rand : `${rand}${suffix}`}`;
    suffix++;
  }

  // Tentukan email (kustom atau otomatis)
  let email = String(email_akun || '').trim().toLowerCase();
  if (email) {
    const existingEmail = await User.findOne({
      where: { [Op.or]: [{ email }, { username: email }] }
    });
    if (existingEmail) {
      const err = new Error(`Email "${email}" sudah terdaftar pada akun lain. Gunakan email berbeda.`);
      err.statusCode = 400;
      throw err;
    }
  } else {
    email = `${username}@ortu.gizita.id`;
    let emailCounter = 1;
    while (await User.findOne({ where: { email } })) {
      email = `${username}${emailCounter}@ortu.gizita.id`;
      emailCounter++;
    }
  }

  // Tentukan password (kustom minimal 6 karakter atau otomatis mudah dibaca)
  let plainPassword = String(password_akun || '').trim();
  if (plainPassword) {
    if (plainPassword.length < 6) {
      const err = new Error('Password akun orang tua minimal 6 karakter.');
      err.statusCode = 400;
      throw err;
    }
  } else {
    const digits = Math.floor(1000 + Math.random() * 9000);
    plainPassword = `gizi${digits}`;
  }

  let resolvedPuskId = puskesmas_id;
  if (!resolvedPuskId) {
    const pusk = await Puskesmas.findOne();
    resolvedPuskId = pusk ? pusk.id : null;
  }

  const salt = await bcrypt.genSalt(10);
  const password_hash = await bcrypt.hash(plainPassword, salt);

  const user = await User.create({
    nama: `Ibu ${cleanName.replace(/^ibu\s+/i, '')}`,
    username,
    email,
    password_hash,
    role: 'orang_tua',
    puskesmas_id: resolvedPuskId,
    no_hp: no_hp || null,
    status_aktif: true
  });

  return {
    user,
    credentials: {
      nama: user.nama,
      username: user.username,
      email: user.email,
      password: plainPassword
    }
  };
}

module.exports = { createParentUserAccount };
