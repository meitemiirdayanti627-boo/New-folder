import { useCallback, useEffect, useState } from "react";
import { api } from "../lib/api";

export function useList(path) {
  const [items, setItems] = useState([]);
  const reload = useCallback(async () => {
    try {
      const { data } = await api.get(path);
      setItems(Array.isArray(data) ? data : []);
    } catch (e) {
      setItems([]);
    }
  }, [path]);
  useEffect(() => { reload(); }, [reload]);
  return [items, reload];
}
