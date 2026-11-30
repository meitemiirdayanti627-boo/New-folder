import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "../components/ui/button";
import { PageHeader, Panel, DataTable, Th, Td } from "../components/Shared";
import { CrudDialog, ConfirmDelete } from "../components/CrudDialog";
import { useList } from "../hooks/useList";
import { useAuth } from "../context/AuthContext";

const FIELDS = [
  { name: "username", label: "Username" },
  { name: "name", label: "Nama Lengkap" },
  { name: "email", label: "Email Google (opsional, untuk login Google)", type: "email", required: false },
  { name: "password", label: "Password (opsional jika hanya login Google)", type: "password", required: false },
  { name: "role", label: "Peran", type: "select", options: [["petugas", "Petugas"], ["admin", "Admin"]] },
];

export default function Settings() {
  const { user } = useAuth();
  const [items, reload] = useList("/users");
  const [edit, setEdit] = useState(null);
  const [del, setDel] = useState(null);
  return (
    <div>
      <PageHeader title="Pengaturan" sub="Kelola akun pengguna yang boleh mengakses sistem">
        <Button data-testid="add-user-button" onClick={() => setEdit({ role: "petugas" })} className="bg-[#1E3A8A] hover:bg-[#2F5BD3] gap-2"><Plus className="w-4 h-4" />Tambah Pengguna</Button>
      </PageHeader>
      <Panel>
        <DataTable empty={!items.length && "Belum ada pengguna"} head={<><Th>Username</Th><Th>Nama</Th><Th>Email Google</Th><Th>Peran</Th><Th className="text-center">Aksi</Th></>}>
          {items.map((u) => (
            <tr key={u.user_id} data-testid={`user-row-${u.username}`}>
              <Td className="font-medium text-slate-800">{u.username}</Td><Td>{u.name}</Td><Td>{u.email || "-"}</Td><Td className="capitalize">{u.role}</Td>
              <Td className="text-center">{u.user_id !== user?.user_id && <button data-testid={`delete-user-${u.username}`} onClick={() => setDel({ id: u.user_id, label: u.username })} className="p-1.5 text-red-600"><Trash2 className="w-4 h-4" /></button>}</Td>
            </tr>
          ))}
        </DataTable>
      </Panel>
      <CrudDialog open={!!edit} initial={edit} onClose={() => setEdit(null)} title="Pengguna" path="/users" fields={FIELDS} onSaved={reload} />
      <ConfirmDelete target={del} onClose={() => setDel(null)} path="/users" onDone={reload} />
    </div>
  );
}
