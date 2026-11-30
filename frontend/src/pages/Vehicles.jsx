import { useMemo, useState } from "react";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "../components/ui/button";
import { PageHeader, Panel, SearchBox, Pager, PER_PAGE, DataTable, Th, Td, StatusBadge } from "../components/Shared";
import { CrudDialog, ConfirmDelete } from "../components/CrudDialog";
import { useList } from "../hooks/useList";

export const JENIS = ["Truk", "Bus", "Pick Up", "Minibus", "Tangki"];
export const statusOf = (v) => (v.stnk && v.sim && v.kir ? "Lengkap" : "Belum Lengkap");
const sel = "h-10 rounded-md border border-input bg-white px-3 text-sm w-full sm:w-48";

export function useVehicles() {
  const [vs, reload] = useList("/vehicles");
  const [cs] = useList("/companies");
  const cm = useMemo(() => Object.fromEntries(cs.map((c) => [c.id, c.nama])), [cs]);
  const items = useMemo(() => vs.map((v) => ({ ...v, nama_perusahaan: cm[v.company_id] || "-", status: statusOf(v) })), [vs, cm]);
  return { items, companies: cs, reload };
}

export default function Vehicles() {
  const { items, companies, reload } = useVehicles();
  const [q, setQ] = useState("");
  const [cid, setCid] = useState("");
  const [jenis, setJenis] = useState("");
  const [page, setPage] = useState(1);
  const [edit, setEdit] = useState(null);
  const [del, setDel] = useState(null);
  const rows = useMemo(() => items.filter((v) => v.nomor_polisi.includes(q.toUpperCase()) && (!cid || v.company_id === cid) && (!jenis || v.jenis === jenis)), [items, q, cid, jenis]);
  const view = rows.slice((page - 1) * PER_PAGE, page * PER_PAGE);
  const fields = [
    { name: "nomor_polisi", label: "Nomor Polisi" },
    { name: "jenis", label: "Jenis Kendaraan", type: "select", options: JENIS.map((x) => [x, x]) },
    { name: "company_id", label: "Perusahaan", type: "select", options: companies.map((c) => [c.id, c.nama]) },
    { name: "stnk", label: "STNK tersedia", type: "check" },
    { name: "sim", label: "SIM pengemudi tersedia", type: "check" },
    { name: "kir", label: "Buku Uji / KIR tersedia", type: "check" },
  ];
  const add = () => (companies.length ? setEdit({ jenis: "Truk" }) : toast.error("Tambahkan data perusahaan terlebih dahulu"));
  const f = (setter) => (e) => { setter(e.target.value); setPage(1); };

  return (
    <div>
      <PageHeader title="Data Kendaraan" sub="Kelola data armada kendaraan">
        <Button data-testid="add-vehicle-button" onClick={add} className="bg-[#1E3A8A] hover:bg-[#2F5BD3] gap-2"><Plus className="w-4 h-4" />Tambah Kendaraan</Button>
      </PageHeader>
      <Panel>
        <div className="flex flex-wrap gap-3 p-4">
          <SearchBox testid="vehicle-search" value={q} onChange={(v) => { setQ(v); setPage(1); }} placeholder="Cari nomor polisi..." />
          <select data-testid="vehicle-company-filter" value={cid} onChange={f(setCid)} className={sel}><option value="">Semua Perusahaan</option>{companies.map((c) => <option key={c.id} value={c.id}>{c.nama}</option>)}</select>
          <select data-testid="vehicle-type-filter" value={jenis} onChange={f(setJenis)} className={sel}><option value="">Semua Jenis</option>{JENIS.map((x) => <option key={x}>{x}</option>)}</select>
        </div>
        <DataTable empty={!rows.length && "Belum ada data kendaraan"} head={<><Th>No</Th><Th>Nomor Polisi</Th><Th>Jenis Kendaraan</Th><Th>Nama Perusahaan</Th><Th>Status Dokumen</Th><Th className="text-center">Aksi</Th></>}>
          {view.map((v, i) => (
            <tr key={v.id} className="hover:bg-blue-50/40 transition-colors" data-testid={`vehicle-row-${v.id}`}>
              <Td>{(page - 1) * PER_PAGE + i + 1}</Td><Td className="font-medium text-slate-800">{v.nomor_polisi}</Td><Td>{v.jenis}</Td><Td>{v.nama_perusahaan}</Td><Td><StatusBadge status={v.status} /></Td>
              <Td className="text-center">
                <button data-testid={`edit-vehicle-${v.id}`} onClick={() => setEdit(v)} className="p-1.5 text-[#2F5BD3] hover:scale-110 transition-transform"><Pencil className="w-4 h-4" /></button>
                <button data-testid={`delete-vehicle-${v.id}`} onClick={() => setDel({ id: v.id, label: v.nomor_polisi })} className="p-1.5 text-red-600 hover:scale-110 transition-transform"><Trash2 className="w-4 h-4" /></button>
              </Td>
            </tr>
          ))}
        </DataTable>
        <Pager page={page} total={rows.length} onPage={setPage} />
      </Panel>
      <CrudDialog open={!!edit} initial={edit} onClose={() => setEdit(null)} title="Kendaraan" path="/vehicles" fields={fields} onSaved={reload} />
      <ConfirmDelete target={del} onClose={() => setDel(null)} path="/vehicles" onDone={reload} />
    </div>
  );
}
