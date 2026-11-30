import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "./ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "./ui/alert-dialog";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Button } from "./ui/button";
import { Checkbox } from "./ui/checkbox";
import { api, errMsg } from "../lib/api";

// fields: [{name,label,type:'text'|'select'|'check'|'date',options:[[value,label]]}]
export function CrudDialog({ open, onClose, title, path, fields, initial, onSaved }) {
  const [form, setForm] = useState({});
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (open) setForm(initial || {}); }, [open, initial]);
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      if (form.id) await api.put(`${path}/${form.id}`, form);
      else await api.post(path, form);
      toast.success("Data berhasil disimpan");
      onSaved();
      onClose();
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-lg" data-testid="crud-dialog">
        <DialogHeader><DialogTitle className="font-display">{form.id ? "Edit" : "Tambah"} {title}</DialogTitle></DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          {fields.map((f) => (
            <div key={f.name} className={f.type === "check" ? "flex items-center gap-2" : "space-y-1.5"}>
              {f.type === "check" ? (
                <>
                  <Checkbox id={f.name} data-testid={`field-${f.name}`} checked={!!form[f.name]} onCheckedChange={(v) => set(f.name, !!v)} />
                  <Label htmlFor={f.name}>{f.label}</Label>
                </>
              ) : (
                <>
                  <Label htmlFor={f.name}>{f.label}</Label>
                  {f.type === "select" ? (
                    <select id={f.name} data-testid={`field-${f.name}`} required value={form[f.name] ?? ""} onChange={(e) => set(f.name, e.target.value)}
                      className="w-full h-10 rounded-md border border-input bg-white px-3 text-sm">
                      <option value="" disabled>Pilih {f.label}</option>
                      {f.options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                    </select>
                  ) : (
                    <Input id={f.name} data-testid={`field-${f.name}`} type={f.type || "text"} required={f.required !== false} value={form[f.name] ?? ""} onChange={(e) => set(f.name, e.target.value)} />
                  )}
                </>
              )}
            </div>
          ))}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>Batal</Button>
            <Button type="submit" disabled={busy} className="bg-[#1E3A8A] hover:bg-[#2F5BD3]" data-testid="crud-save-button">{busy ? "Menyimpan..." : "Simpan"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function ConfirmDelete({ target, onClose, path, onDone }) {
  const go = async () => {
    try {
      await api.delete(`${path}/${target.id}`);
      toast.success("Data dihapus");
      onDone();
    } catch (err) {
      toast.error(errMsg(err));
    }
    onClose();
  };
  return (
    <AlertDialog open={!!target} onOpenChange={(o) => !o && onClose()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Hapus data?</AlertDialogTitle>
          <AlertDialogDescription>{target?.label} akan dihapus permanen.</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Batal</AlertDialogCancel>
          <AlertDialogAction onClick={go} className="bg-red-600 hover:bg-red-700" data-testid="confirm-delete-button">Hapus</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
