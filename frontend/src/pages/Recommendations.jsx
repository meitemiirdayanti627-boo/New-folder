import { useMemo, useState } from "react";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "../components/ui/button";
import { PageHeader, Panel, SearchBox, Pager, PER_PAGE, DataTable, Th, Td, StatusBadge } from "../components/Shared";
import { CrudDialog, ConfirmDelete } from "../components/CrudDialog";
import { useList } from "../hooks/useList";
import { useVehicles } from "./Vehicles";

const JENIS_REK = ["Toleransi Muatan", "Izin Trayek", "Dispensasi Jalan", "Uji Berkala", "Mobil Barang Khusus", "Lainnya"];

export default function Recommendations() {
  const [items, reload] = useList("/recommendations");
  const { items: vehicles } = useVehicles();
  const vm = useMemo(() => Object.fromEntries(vehicles.map((v) => [v.id, v])), [vehicles]);
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [edit, setEdit] = useState(null);
  const [del, setDel] = useState(null);
  const rows = useMemo(() => items.filter((r) => `${r.nomor_surat} ${vm[r.vehicle_id]?.nomor_polisi || ""}`.toLowerCase().includes(q.toLowerCase())), [items, q, vm]);
  const view = rows.slice((page - 1) * PER_PAGE, page * PER_PAGE);
  const fields = [
    { name: "nomor_surat", label: "Nomor Surat" },
    { name: "tanggal", label: "Tanggal", type: "date" },
    { name: "vehicle_id", label: "Kendaraan", type: "select", options: vehicles.map((v) => [v.id, `${v.nomor_polisi} — ${v.nama_perusahaan}`]) },
    { name: "jenis", label: "Jenis Rekomendasi", type: "select", options: JENIS_REK.map((x) => [x, x]) },
    { name: "status", label: "Status", type: "select", options: ["Proses", "Disetujui", "Ditolak"].map((x) => [x, x]) },
    { name: "keterangan", label: "Keterangan", required: false },
    
  ];
  const add = () => (vehicles.length ? setEdit({ jenis: "Toleransi Muatan", status: "Proses", tanggal: new Date().toISOString().slice(0, 10) }) : toast.error("Tambahkan data kendaraan terlebih dahulu"));

  return (
    <div>
      <PageHeader title="Rekomendasi" sub="Kelola surat rekomendasi toleransi Dishub">
        <Button data-testid="add-rec-button" onClick={add} className="bg-[#1E3A8A] hover:bg-[#2F5BD3] gap-2"><Plus className="w-4 h-4" />Tambah Rekomendasi</Button>
      </PageHeader>
      <Panel>
        <div className="flex flex-wrap gap-3 p-4"><SearchBox testid="rec-search" value={q} onChange={(v) => { setQ(v); setPage(1); }} placeholder="Cari nomor surat / nomor polisi..." /></div>
        <DataTable empty={!rows.length && "Belum ada data rekomendasi"} head={<><Th>No</Th><Th>Nomor Surat</Th><Th>Tanggal</Th><Th>Nomor Polisi</Th><Th>Perusahaan</Th><Th>Jenis</Th><Th>Status</Th><Th className="text-center">Aksi</Th></>}>
          {view.map((r, i) => (
            <tr key={r.id} className="hover:bg-blue-50/40 transition-colors" data-testid={`rec-row-${r.id}`}>
              <Td>{(page - 1) * PER_PAGE + i + 1}</Td><Td className="font-medium text-slate-800">{r.nomor_surat}</Td><Td>{r.tanggal}</Td>
              <Td>{vm[r.vehicle_id]?.nomor_polisi || "-"}</Td><Td>{vm[r.vehicle_id]?.nama_perusahaan || "-"}</Td><Td>{r.jenis}</Td><Td><StatusBadge status={r.status} /></Td>
              <Td className="text-center">
                <button data-testid={`edit-rec-${r.id}`} onClick={() => setEdit(r)} className="p-1.5 text-[#2F5BD3] hover:scale-110 transition-transform"><Pencil className="w-4 h-4" /></button>
                <button data-testid={`delete-rec-${r.id}`} onClick={() => setDel({ id: r.id, label: r.nomor_surat })} className="p-1.5 text-red-600 hover:scale-110 transition-transform"><Trash2 className="w-4 h-4" /></button>
              </Td>
            </tr>
          ))}
        </DataTable>
        <Pager page={page} total={rows.length} onPage={setPage} />
      </Panel>
      <CrudDialog open={!!edit} initial={edit} onClose={() => setEdit(null)} title="Rekomendasi" path="/recommendations" fields={fields} onSaved={reload} />
      <ConfirmDelete target={del} onClose={() => setDel(null)} path="/recommendations" onDone={reload} />
    </div>
  );
}
