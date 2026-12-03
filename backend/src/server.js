const app = require('./app');
const { sequelize, Puskesmas, WilayahPosyandu, PengaturanSistem, WhoLms, User, OrangTua } = require('./models');
const CronService = require('./services/cronService');
const whoStandards = require('who-growth-standards');
const mysql = require('mysql2/promise');
const path = require('path');
const fs = require('fs');

const PORT = process.env.PORT || 5000;

// Pastikan direktori uploads tersedia
const uploadsDir = path.join(__dirname, '../uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

async function ensureDatabaseAndSchema() {
  const connectionUrl = process.env.MYSQL_URL || process.env.DATABASE_URL;
  const dbName = process.env.DB_NAME || process.env.MYSQLDATABASE || 'gizita_db';
  const host = process.env.DB_HOST || process.env.MYSQLHOST || '127.0.0.1';
  const port = parseInt(process.env.DB_PORT || process.env.MYSQLPORT || '3306', 10);
  const user = process.env.DB_USER || process.env.MYSQLUSER || 'root';
  const password = process.env.DB_PASS ?? process.env.MYSQLPASSWORD ?? '';

  // 1. Buat database jika belum ada di MySQL (lewati jika pakai managed MYSQL_URL)
  if (!connectionUrl) {
    try {
      const rawConn = await mysql.createConnection({ host, port, user, password });
      await rawConn.query(`CREATE DATABASE IF NOT EXISTS \`${dbName}\` DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;`);
      await rawConn.end();
    } catch (err) {
      console.warn('⚠️ Peringatan koneksi awal database:', err.message);
    }
  }

  // Tunggu database siap (berguna saat MySQL container baru boot di cloud/Railway)
  for (let attempt = 1; attempt <= 5; attempt++) {
    try {
      await sequelize.authenticate();
      break;
    } catch (err) {
      if (attempt === 5) throw err;
      console.warn(`⏳ Menunggu MySQL siap (percobaan ${attempt}/5): ${err.message}`);
      await new Promise((resolve) => setTimeout(resolve, 3000));
    }
  }

  // 2. Buat seluruh tabel otomatis jika belum ada di database
  await sequelize.sync();
  // Pastikan kolom ENUM role pada tabel users mendukung peran 'orang_tua' pada database lama
  try {
    await sequelize.query("ALTER TABLE `users` MODIFY COLUMN `role` ENUM('admin', 'petugas_gizi', 'dokter', 'orang_tua') NOT NULL DEFAULT 'petugas_gizi'");
  } catch (err) {
    console.warn('⚠️ Catatan migrasi kolom role:', err.message);
  }
  // Pastikan kolom user_id pada tabel orang_tua tersedia untuk relasi 1 akun orang tua -> banyak anak
  try {
    const [cols] = await sequelize.query("SHOW COLUMNS FROM `orang_tua` LIKE 'user_id'");
    if (!cols || cols.length === 0) {
      await sequelize.query('ALTER TABLE `orang_tua` ADD COLUMN `user_id` INTEGER NULL UNIQUE');
      await sequelize.query('ALTER TABLE `orang_tua` ADD CONSTRAINT `fk_orang_tua_user` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE');
    }
  } catch (err) {
    console.warn('⚠️ Catatan migrasi kolom orang_tua.user_id:', err.message);
  }
  console.log('✅ Skema tabel database (19 tabel) siap dan sinkron!');

  // 3. Pastikan data profil Puskesmas default ada
  try {
    let pusk = await Puskesmas.findOne();
    if (!pusk) {
      pusk = await Puskesmas.create({
        nama: 'Puskesmas Kebun Kopi',
        alamat: 'Jl. Kebun Kopi No. 45, Kel. Thehok, Kec. Jambi Selatan, Kota Jambi',
        telepon: '0741-654321',
        email: 'kebunkopi.pusk@gmail.com',
        kepala: 'dr. Hj. Siti Rahma, M.Kes'
      });

      await WilayahPosyandu.bulkCreate([
        { puskesmas_id: pusk.id, nama_posyandu: 'Posyandu Mawar', kelurahan_desa: 'Thehok', alamat: 'RT 04 Kelurahan Thehok' },
        { puskesmas_id: pusk.id, nama_posyandu: 'Posyandu Melati', kelurahan_desa: 'Handil Jaya', alamat: 'RT 12 Kelurahan Handil Jaya' },
        { puskesmas_id: pusk.id, nama_posyandu: 'Posyandu Anggrek', kelurahan_desa: 'Paal Merah', alamat: 'RT 08 Kelurahan Paal Merah' },
        { puskesmas_id: pusk.id, nama_posyandu: 'Posyandu Kamboja', kelurahan_desa: 'Kebun Kopi', alamat: 'RT 15 Kelurahan Kebun Kopi' }
      ]);
    }

    const pSettings = await PengaturanSistem.count();
    if (pSettings === 0) {
      await PengaturanSistem.bulkCreate([
        { key: 'nama_aplikasi', value: 'Gizita' },
        { key: 'logo_url', value: '/logo.png' },
        { key: 'nama_puskesmas', value: 'Puskesmas Kebun Kopi' },
        { key: 'alamat_puskesmas', value: 'Jl. Kebun Kopi No. 45, Kota Jambi' },
        { key: 'kontak_puskesmas', value: '0741-654321 / 0812-7890-1234' },
        { key: 'hari_pengingat_notifikasi', value: '1' }
      ]);
    }

    const bcrypt = require('bcryptjs');
    const demoUsers = [
      {
        nama: 'Administrator Sara',
        username: 'saragizi',
        email: 'saragizi@gizita.id',
        rawPassword: 'saragizi',
        role: 'admin',
        no_hp: '081111111111'
      },
      {
        nama: 'Dita, S.Gz (Petugas Gizi)',
        username: 'ditagizi',
        email: 'ditagizi@gizita.id',
        rawPassword: 'ditagizi',
        role: 'petugas_gizi',
        no_hp: '082222222222'
      },
      {
        nama: 'dr. Rasyid (Dokter Puskesmas)',
        username: 'rasyidgizi',
        email: 'rasyidgizi@gizita.id',
        rawPassword: 'rasyidgizi',
        role: 'dokter',
        no_hp: '083333333333'
      },
      {
        nama: 'Ibu Ani (Orang Tua)',
        username: 'ortugizi',
        email: 'ortugizi@gizita.id',
        rawPassword: 'ortugizi',
        role: 'orang_tua',
        no_hp: '084444444444'
      }
    ];

    let createdDemo = 0;
    for (const demo of demoUsers) {
      const exists = await User.findOne({ where: { username: demo.username } });
      if (!exists) {
        const salt = await bcrypt.genSalt(10);
        await User.create({
          nama: demo.nama,
          username: demo.username,
          email: demo.email,
          password_hash: await bcrypt.hash(demo.rawPassword, salt),
          role: demo.role,
          puskesmas_id: pusk.id,
          no_hp: demo.no_hp,
          status_aktif: true
        });
        createdDemo++;
      }
    }
    if (createdDemo > 0) {
      console.log(`✅ ${createdDemo} akun demo awal berhasil dibuat otomatis.`);
    }

    // Pastikan akun demo ortugizi terhubung ke 1 profil OrangTua agar siap ditautkan dengan anak
    const demoOrtuUser = await User.findOne({ where: { username: 'ortugizi' } });
    if (demoOrtuUser) {
      const existingOrtuProfile = await OrangTua.findOne({ where: { user_id: demoOrtuUser.id } });
      if (!existingOrtuProfile) {
        const defaultPos = await WilayahPosyandu.findOne();
        await OrangTua.create({
          nama_ibu: 'Ani Wulandari',
          nama_ayah: 'Budi Santoso',
          no_hp: '084444444444',
          alamat: 'RT 04 Kelurahan Thehok, Kota Jambi',
          pekerjaan: 'Ibu Rumah Tangga',
          wilayah_posyandu_id: defaultPos ? defaultPos.id : null,
          user_id: demoOrtuUser.id
        });
      }
    }

    const whoCount = await WhoLms.count();
    if (whoCount === 0) {
      const whoRows = [];
      for (const sex of ['male', 'female']) {
        const table = whoStandards.getTable('wfa', sex);
        const genderKey = sex === 'male' ? 'L' : 'P';
        for (let month = 0; month <= 60; month++) {
          const day = Math.min(Math.round(month * 30.4375), table.lms.length - 1);
          const lms = table.lms[day];
          if (lms) whoRows.push({ indikator: 'BBU', jenis_kelamin: genderKey, umur_bulan_atau_tinggi: month, L: lms[0], M: lms[1], S: lms[2] });
        }
      }
      for (const sex of ['male', 'female']) {
        const table = whoStandards.getTable('lhfa', sex);
        const genderKey = sex === 'male' ? 'L' : 'P';
        for (let month = 0; month <= 60; month++) {
          const day = Math.min(Math.round(month * 30.4375), table.lms.length - 1);
          const lms = table.lms[day];
          if (lms) whoRows.push({ indikator: 'TBU', jenis_kelamin: genderKey, umur_bulan_atau_tinggi: month, L: lms[0], M: lms[1], S: lms[2] });
        }
      }
      for (const sex of ['male', 'female']) {
        const table = whoStandards.getTable('wfl', sex);
        const genderKey = sex === 'male' ? 'L' : 'P';
        for (let cm = 45.0; cm <= 110.0; cm += 0.5) {
          const idx = Math.min(Math.round((cm - table.start) / table.step), table.lms.length - 1);
          const lms = table.lms[idx];
          if (lms) whoRows.push({ indikator: 'BBPB', jenis_kelamin: genderKey, umur_bulan_atau_tinggi: cm, L: lms[0], M: lms[1], S: lms[2] });
        }
      }
      for (const sex of ['male', 'female']) {
        const table = whoStandards.getTable('wfh', sex);
        const genderKey = sex === 'male' ? 'L' : 'P';
        for (let cm = 65.0; cm <= 120.0; cm += 0.5) {
          const idx = Math.min(Math.round((cm - table.start) / table.step), table.lms.length - 1);
          const lms = table.lms[idx];
          if (lms) whoRows.push({ indikator: 'BBTB', jenis_kelamin: genderKey, umur_bulan_atau_tinggi: cm, L: lms[0], M: lms[1], S: lms[2] });
        }
      }
      await WhoLms.bulkCreate(whoRows);
    }
  } catch (err) {
    console.warn('⚠️ Catatan inisialisasi master data awal:', err.message);
  }
}

async function startServer() {
  try {
    await ensureDatabaseAndSchema();
    console.log('✅ Koneksi ke MySQL Database (gizita_db) berhasil terhubung!');

    // Mulai Scheduler Cron Job
    CronService.startScheduler();

    app.listen(PORT, '0.0.0.0', () => {
      console.log(`🚀 Gizita Backend API berjalan di port ${PORT}`);
      console.log(`🩺 Mode: ${process.env.NODE_ENV || 'development'}`);
    });
  } catch (err) {
    console.error('❌ Gagal menyambung ke database MySQL:', err.message);
    process.exit(1);
  }
}

startServer();
