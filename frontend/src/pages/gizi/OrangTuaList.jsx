import React, { useState, useEffect } from 'react';
import { UserCheck, Plus, Search, Edit, Trash2, Phone, Baby, KeyRound, Mail } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import Select from '../../components/common/Select';
import Table from '../../components/common/Table';
import Pagination from '../../components/common/Pagination';
import Modal from '../../components/common/Modal';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import ParentAccountModal from '../../components/common/ParentAccountModal';

const OrangTuaList = () => {
  const { role } = useAuth();
  const toast = useToast();

  const [orangTua, setOrangTua] = useState([]);
  const [loading, setLoading] = useState(true);
  const [posyanduList, setPosyanduList] = useState([]);

  const [search, setSearch] = useState('');
  const [posyanduId, setPosyanduId] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);

  // Modals
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [selectedOrtu, setSelectedOrtu] = useState(null);
  const [modalLoading, setModalLoading] = useState(false);
  const [creatingAccountId, setCreatingAccountId] = useState(null);

  // Modal tampilkan email & password akun orang tua yang baru dibuat
  const [createdAkun, setCreatedAkun] = useState(null);

  const [formData, setFormData] = useState({
    nama_ibu: '',
    nama_ayah: '',
    nik: '',
    no_hp: '',
    alamat: '',
    pekerjaan: '',
    wilayah_posyandu_id: '',
    email_akun: '',
    password_akun: ''
  });

  const canManage = role === 'admin' || role === 'petugas_gizi';

  const fetchDependencies = async () => {
    try {
      const res = await api.get('/posyandu');
      if (res.data.success) setPosyanduList(res.data.data || []);
    } catch {
      // Ignore
    }
  };

  const fetchOrangTua = async () => {
    try {
      setLoading(true);
      const res = await api.get(
        `/orang-tua?page=${page}&limit=10&search=${search}&posyandu_id=${posyanduId}`
      );
      if (res.data.success) {
        setOrangTua(res.data.data.orang_tua || []);
        setTotalPages(res.data.data.totalPages || 1);
        setTotalItems(res.data.data.total || 0);
      }
    } catch {
      toast.error('Gagal mengambil data orang tua.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDependencies();
  }, []);

  useEffect(() => {
    fetchOrangTua();
  }, [page, search, posyanduId]);

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      setModalLoading(true);
      if (selectedOrtu) {
        const res = await api.put(`/orang-tua/${selectedOrtu.id}`, formData);
        if (res.data.success) {
          toast.success('Data orang tua berhasil diperbarui.');
          setIsModalOpen(false);
          fetchOrangTua();
        }
      } else {
        const res = await api.post('/orang-tua', {
          ...formData,
          buat_akun: true
        });
        if (res.data.success) {
          toast.success(res.data.message || 'Data orang tua dan akun login berhasil dibuat.');
          setIsModalOpen(false);
          fetchOrangTua();
          if (res.data.akun_login) {
            setCreatedAkun(res.data.akun_login);
          }
        }
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Gagal menyimpan data orang tua.');
    } finally {
      setModalLoading(false);
    }
  };

  const handleGenerateAccount = async (ortuRow) => {
    try {
      setCreatingAccountId(ortuRow.id);
      const res = await api.post(`/orang-tua/${ortuRow.id}/buat-akun`);
      if (res.data.success) {
        toast.success('Akun login orang tua berhasil dibuat.');
        fetchOrangTua();
        if (res.data.akun_login) {
          setCreatedAkun(res.data.akun_login);
        }
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Gagal membuat akun login orang tua.');
    } finally {
      setCreatingAccountId(null);
    }
  };

  const handleDelete = async () => {
    try {
      setModalLoading(true);
      const res = await api.delete(`/orang-tua/${selectedOrtu.id}`);
      if (res.data.success) {
        toast.success('Data orang tua berhasil dihapus.');
        setIsDeleteOpen(false);
        fetchOrangTua();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Gagal menghapus data orang tua.');
    } finally {
      setModalLoading(false);
    }
  };

  const openAdd = () => {
    setSelectedOrtu(null);
    setFormData({
      nama_ibu: '',
      nama_ayah: '',
      nik: '',
      no_hp: '',
      alamat: '',
      pekerjaan: '',
      wilayah_posyandu_id: posyanduList[0]?.id || '',
      email_akun: '',
      password_akun: ''
    });
    setIsModalOpen(true);
  };

  const openEdit = (o) => {
    setSelectedOrtu(o);
    setFormData({
      nama_ibu: o.nama_ibu,
      nama_ayah: o.nama_ayah || '',
      nik: o.nik || '',
      no_hp: o.no_hp || '',
      alamat: o.alamat || '',
      pekerjaan: o.pekerjaan || '',
      wilayah_posyandu_id: o.wilayah_posyandu_id || '',
      email_akun: o.akunUser?.email || '',
      password_akun: ''
    });
    setIsModalOpen(true);
  };

  const columns = [
    {
      header: 'Nama Orang Tua',
      render: (r) => (
        <div>
          <span className="font-bold text-slate-900 block">
            {/^ibu\s+/i.test(r.nama_ibu || '') ? r.nama_ibu : `Ibu ${r.nama_ibu}`}
          </span>
          <span className="text-xs text-slate-500">
            Ayah: {r.nama_ayah || '-'} • NIK: {r.nik || '-'}
          </span>
        </div>
      )
    },
    {
      header: 'Kontak & Alamat',
      render: (r) => (
        <div>
          <span className="text-xs font-semibold text-slate-800 flex items-center gap-1">
            <Phone className="w-3 h-3 text-teal-600" /> {r.no_hp || '-'}
          </span>
          <span className="text-[11px] text-slate-500 truncate block max-w-xs">{r.alamat || '-'}</span>
        </div>
      )
    },
    {
      header: 'Akun Login',
      render: (r) =>
        r.akunUser ? (
          <div>
            <span className="text-xs font-semibold text-teal-800 flex items-center gap-1">
              <Mail className="w-3 h-3 text-teal-600 shrink-0" />
              <span className="truncate max-w-[170px]">{r.akunUser.email}</span>
            </span>
            <span className="text-[11px] text-slate-500 font-mono block">
              @{r.akunUser.username}
            </span>
          </div>
        ) : canManage ? (
          <Button
            variant="outline"
            size="sm"
            icon={KeyRound}
            loading={creatingAccountId === r.id}
            onClick={() => handleGenerateAccount(r)}
          >
            Buat Akun
          </Button>
        ) : (
          <span className="text-xs text-slate-400 italic">Belum ada akun</span>
        )
    },
    {
      header: 'Posyandu',
      render: (r) => (
        <span className="text-xs text-slate-700 font-medium">
          {r.wilayahPosyandu?.nama_posyandu || '-'}
        </span>
      )
    },
    {
      header: 'Anak Balita Terhubung',
      render: (r) => {
        const anak = r.anak || [];
        if (anak.length === 0) return <span className="text-xs text-slate-400 italic">Belum ada</span>;
        return (
          <div className="flex flex-wrap gap-1">
            {anak.map((a) => (
              <span
                key={a.id}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-teal-50 text-teal-800 text-[11px] font-semibold border border-teal-100"
              >
                <Baby className="w-3 h-3 text-teal-600" /> {a.nama}
              </span>
            ))}
          </div>
        );
      }
    },
    {
      header: 'Aksi',
      align: 'right',
      render: (r) => (
        <div className="flex items-center justify-end gap-1.5">
          {canManage ? (
            <>
              <Button variant="ghost" size="sm" onClick={() => openEdit(r)} title="Edit Orang Tua">
                <Edit className="w-3.5 h-3.5 text-blue-600" />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                title="Hapus Orang Tua"
                onClick={() => {
                  setSelectedOrtu(r);
                  setIsDeleteOpen(true);
                }}
              >
                <Trash2 className="w-3.5 h-3.5 text-red-500" />
              </Button>
            </>
          ) : (
            <span className="text-[11px] text-slate-400">Hanya lihat</span>
          )}
        </div>
      )
    }
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <UserCheck className="w-5 h-5 text-teal-600" /> Data Orang Tua / Wali
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Daftar orang tua beserta akun login otomatis untuk memantau gizi satu atau beberapa balita
          </p>
        </div>
        {canManage && (
          <Button variant="primary" icon={Plus} onClick={openAdd}>
            Tambah Orang Tua & Akun
          </Button>
        )}
      </div>

      <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-soft flex flex-col sm:flex-row gap-3">
        <div className="flex-1">
          <Input
            icon={Search}
            placeholder="Cari nama ibu, ayah, atau NIK..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </div>
        <div className="w-full sm:w-64">
          <Select
            value={posyanduId}
            onChange={(e) => {
              setPosyanduId(e.target.value);
              setPage(1);
            }}
            options={[
              { value: '', label: 'Semua Posyandu' },
              ...posyanduList.map((p) => ({ value: p.id, label: p.nama_posyandu }))
            ]}
          />
        </div>
      </div>

      <Table
        columns={columns}
        data={orangTua}
        loading={loading}
        emptyMessage="Tidak ada data orang tua ditemukan"
      />

      <Pagination
        currentPage={page}
        totalPages={totalPages}
        totalItems={totalItems}
        pageSize={10}
        onPageChange={setPage}
      />

      {/* Modal Tambah / Edit */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={selectedOrtu ? 'Ubah Data Orang Tua' : 'Tambah Orang Tua & Buat Akun Login'}
        subtitle={
          selectedOrtu
            ? 'Perbarui identitas orang tua dan domisili balita'
            : 'Akun login orang tua akan dibuat otomatis begitu data disimpan'
        }
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Nama Ibu"
              value={formData.nama_ibu}
              onChange={(e) => setFormData({ ...formData, nama_ibu: e.target.value })}
              placeholder="Contoh: Siti Aminah"
              required
            />
            <Input
              label="Nama Ayah"
              value={formData.nama_ayah}
              onChange={(e) => setFormData({ ...formData, nama_ayah: e.target.value })}
              placeholder="Contoh: Ahmad Fauzi"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Nomor Induk Kependudukan (NIK)"
              value={formData.nik}
              onChange={(e) => setFormData({ ...formData, nik: e.target.value })}
              placeholder="16 digit NIK"
            />
            <Input
              label="Nomor Telepon / WhatsApp"
              value={formData.no_hp}
              onChange={(e) => setFormData({ ...formData, no_hp: e.target.value })}
              placeholder="081234567890"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Select
              label="Posyandu Domisili"
              value={formData.wilayah_posyandu_id}
              onChange={(e) => setFormData({ ...formData, wilayah_posyandu_id: e.target.value })}
              options={posyanduList.map((p) => ({ value: p.id, label: p.nama_posyandu }))}
              placeholder="Pilih Posyandu"
            />
            <Input
              label="Pekerjaan"
              value={formData.pekerjaan}
              onChange={(e) => setFormData({ ...formData, pekerjaan: e.target.value })}
              placeholder="Wiraswasta / IRT"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Alamat Tempat Tinggal
            </label>
            <textarea
              rows={2}
              value={formData.alamat}
              onChange={(e) => setFormData({ ...formData, alamat: e.target.value })}
              placeholder="RT 04 Kelurahan Thehok"
              className="w-full bg-white border border-slate-300 text-slate-900 text-sm rounded-xl p-3 focus:border-teal-600 focus:outline-none"
            />
          </div>

          {/* Kredensial Akun Login Orang Tua saat tambah baru */}
          {!selectedOrtu && (
            <div className="p-4 rounded-2xl bg-teal-50/60 border border-teal-200/80 space-y-3">
              <div>
                <p className="text-xs font-bold text-teal-900 flex items-center gap-1.5">
                  <KeyRound className="w-4 h-4 text-teal-700" />
                  Akun Login Orang Tua (Otomatis Dibuat)
                </p>
                <p className="text-[11px] text-teal-800 mt-0.5">
                  Kosongkan kolom di bawah jika ingin sistem membuatkan email dan password otomatis. Email & password langsung tampil setelah disimpan.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Input
                  label="Email Login (Opsional)"
                  type="email"
                  value={formData.email_akun}
                  onChange={(e) => setFormData({ ...formData, email_akun: e.target.value })}
                  placeholder="Otomatis jika kosong"
                />
                <Input
                  label="Password Login (Opsional)"
                  type="text"
                  value={formData.password_akun}
                  onChange={(e) => setFormData({ ...formData, password_akun: e.target.value })}
                  placeholder="Min. 6 karakter / otomatis"
                />
              </div>
            </div>
          )}

          <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
            <Button variant="secondary" onClick={() => setIsModalOpen(false)}>
              Batal
            </Button>
            <Button type="submit" variant="primary" loading={modalLoading}>
              {selectedOrtu ? 'Perbarui Data' : 'Simpan & Buat Akun'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal Tampil Kredensial Akun Orang Tua */}
      <ParentAccountModal
        isOpen={Boolean(createdAkun)}
        onClose={() => setCreatedAkun(null)}
        akun={createdAkun}
      />

      {/* Confirm Delete */}
      <ConfirmDialog
        isOpen={isDeleteOpen}
        onClose={() => setIsDeleteOpen(false)}
        onConfirm={handleDelete}
        loading={modalLoading}
        title="Hapus Data Orang Tua"
        message={`Apakah Anda yakin ingin menghapus data Ibu ${selectedOrtu?.nama_ibu}?`}
      />
    </div>
  );
};

export default OrangTuaList;
