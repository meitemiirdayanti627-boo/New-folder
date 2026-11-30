import { useMemo, useState } from "react";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { Button } from "../components/ui/button";
import { PageHeader, Panel, SearchBox, Pager, PER_PAGE, DataTable, Th, Td } from "../components/Shared";
import { CrudDialog, ConfirmDelete } from "../components/CrudDialog";
import { useList } from "../hooks/useList";

export const LAYANAN = ["Angkutan Umum", "Angkutan Barang", "Angkutan Penumpang", "Angkutan Pariwisata"];
const FIELDS = [
  { name: "nama", label: "Nama Perusahaan" },
  { name: "alamat", label: "Alamat" },
  { name: "penanggung_jawab", label: "Penanggung Jawab" },
  { name: "jenis_layanan", label: "Jenis Layanan", type: "select", options: LAYANAN.map((x) => [x, x]) },
];
const sel = "h-10 rounded-md border border-input bg-white px-3 text-sm";

export default function Companies() {
  const [items, reload] = useList("/companies");
  const [q, setQ] = useState("");
  const [jenis, setJenis] = useState("");
  const [page, setPage] = useState(1);
  const [edit, setEdit] = useState(null);
  const [del, setDel] = useState(null);
  const rows = useMemo(() => items.filter((c) => c.nama.toLowerCase().includes(q.toLowerCase()) && (!jenis || c.jenis_layanan === jenis)), [items, q, jenis]);
  const view = rows.slice((page - 1) * PER_PAGE, page * PER_PAGE);

  return (
    <div>
      <PageHeader title="Data Perusahaan" sub="Kelola data perusahaan angkutan">
        <Button data-testid="add-company-button" onClick={() => setEdit({ jenis_layanan: "Angkutan Umum" })} className="bg-[#1E3A8A] hover:bg-[#2F5BD3] gap-2"><Plus className="w-4 h-4" />Tambah Perusahaan</Button>
      </PageHeader>
      <Panel>
        <div className="flex flex-wrap gap-3 p-4">
          <SearchBox testid="company-search" value={q} onChange={(v) => { setQ(v); setPage(1); }} placeholder="Cari nama perusahaan..." />
          <select data-testid="company-filter" value={jenis} onChange={(e) => { setJenis(e.target.value); setPage(1); }} className={`${sel} w-full sm:w-48`}>
            <option value="">Semua</option>{LAYANAN.map((x) => <option key={x}>{x}</option>)}
          </select>
        </div>
        <DataTable empty={!rows.length && "Belum ada data perusahaan"} head={<><Th>No</Th><Th>Nama Perusahaan</Th><Th>Alamat</Th><Th>Jenis Layanan</Th><Th className="text-center">Aksi</Th></>}>
          {view.map((c, i) => (
            <tr key={c.id} className="hover:bg-blue-50/40 transition-colors" data-testid={`company-row-${c.id}`}>
              <Td>{(page - 1) * PER_PAGE + i + 1}</Td><Td className="font-medium text-slate-800">{c.nama}</Td><Td>{c.alamat}</Td><Td>{c.jenis_layanan}</Td>
              <Td className="text-center">
                <button data-testid={`edit-company-${c.id}`} onClick={() => setEdit(c)} className="p-1.5 text-[#2F5BD3] hover:scale-110 transition-transform"><Pencil className="w-4 h-4" /></button>
                <button data-testid={`delete-company-${c.id}`} onClick={() => setDel({ id: c.id, label: c.nama })} className="p-1.5 text-red-600 hover:scale-110 transition-transform"><Trash2 className="w-4 h-4" /></button>
              </Td>
            </tr>
          ))}
        </DataTable>
        <Pager page={page} total={rows.length} onPage={setPage} />
      </Panel>
      <CrudDialog open={!!edit} initial={edit} onClose={() => setEdit(null)} title="Perusahaan" path="/companies" fields={FIELDS} onSaved={reload} />
      <ConfirmDelete target={del} onClose={() => setDel(null)} path="/companies" onDone={reload} />
    </div>
  );
}
